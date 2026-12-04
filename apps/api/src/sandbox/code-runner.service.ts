import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { chmod, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Injectable } from '@nestjs/common';

interface LanguageSpec {
  image: string;
  /** Source file name; Java requires the public class to be Main. */
  file: string;
  runtime: string;
  /** Shell command run once per submission in its own container; it writes its result to /out. */
  compile?: string;
  /** Command for one test: `seconds` is the whole-second time limit, `memoryMb` the memory limit of the problem. */
  run: (seconds: number, memoryMb: number) => string[];
  /** Memory the runtime itself needs on top of the problem's limit (JVM metadata, threads). */
  extraMemoryMb: number;
  pids: number;
  /** Size of the /tmp tmpfs while compiling, in MB (default 64). */
  compileTmpMb?: number;
}

const NODE = 'node:24-alpine';
// Built from infra/docker/runner/Dockerfile.gcc and Dockerfile.go (see README); the other images come from Docker Hub.
const GCC = 'techmock/runner-gcc:1';
const GO = 'techmock/runner-go:1';

export const LANGUAGES = {
  javascript: { image: NODE, file: 'main.js', runtime: 'Node.js 24', run: (s) => ['timeout', String(s), 'node', 'main.js'], extraMemoryMb: 0, pids: 64 },
  typescript: {
    image: NODE,
    file: 'main.ts',
    runtime: 'TypeScript (Node.js 24, xóa kiểu)',
    run: (s) => ['timeout', String(s), 'node', '--no-warnings', 'main.ts'],
    extraMemoryMb: 0,
    pids: 64,
  },
  python: { image: 'python:3.13-alpine', file: 'main.py', runtime: 'Python 3.13', run: (s) => ['timeout', String(s), 'python', 'main.py'], extraMemoryMb: 0, pids: 64 },
  java: {
    image: 'eclipse-temurin:21-jdk-alpine',
    file: 'Main.java',
    runtime: 'Java 21',
    compile: 'javac -d /out Main.java',
    run: (s, mb) => ['timeout', String(s), 'java', `-Xmx${mb}m`, '-XX:+UseSerialGC', '-XX:-UsePerfData', '-cp', '/out', 'Main'],
    extraMemoryMb: 256,
    pids: 128,
  },
  cpp: {
    image: GCC,
    file: 'main.cpp',
    runtime: 'C++20 (g++)',
    compile: 'g++ -O2 -std=c++20 -o /out/main main.cpp',
    run: (s) => ['timeout', String(s), '/out/main'],
    extraMemoryMb: 0,
    pids: 64,
  },
  c: {
    image: GCC,
    file: 'main.c',
    runtime: 'C17 (gcc)',
    compile: 'gcc -O2 -std=c17 -o /out/main main.c -lm',
    run: (s) => ['timeout', String(s), '/out/main'],
    extraMemoryMb: 0,
    pids: 64,
  },
  go: {
    image: GO,
    file: 'main.go',
    runtime: 'Go 1.23',
    // The root file system is read-only: copy the image's warm standard-library cache into /tmp (a tmpfs, enlarged for the compile step).
    compile: 'export HOME=/tmp GOCACHE=/tmp/gocache && cp -r /gocache /tmp/gocache && go build -o /out/main main.go',
    compileTmpMb: 192,
    run: (s) => ['timeout', String(s), '/out/main'],
    extraMemoryMb: 64,
    pids: 128,
  },
  rust: {
    image: 'rust:1-alpine',
    file: 'main.rs',
    runtime: 'Rust 1 (rustc -O)',
    compile: 'export HOME=/tmp && rustc --edition 2021 -O -o /out/main main.rs',
    compileTmpMb: 256,
    run: (s) => ['timeout', String(s), '/out/main'],
    extraMemoryMb: 0,
    pids: 64,
  },
  php: {
    image: 'php:8.3-cli-alpine',
    file: 'main.php',
    runtime: 'PHP 8.3',
    run: (s, mb) => ['timeout', String(s), 'php', '-d', `memory_limit=${mb}M`, 'main.php'],
    extraMemoryMb: 32,
    pids: 64,
  },
  ruby: {
    image: 'ruby:3.3-alpine',
    file: 'main.rb',
    runtime: 'Ruby 3.3',
    run: (s) => ['timeout', String(s), 'ruby', 'main.rb'],
    extraMemoryMb: 32,
    pids: 64,
  },
} satisfies Record<string, LanguageSpec>;

export type Language = keyof typeof LANGUAGES;
export const LANGUAGE_KEYS = Object.keys(LANGUAGES) as Language[];

export interface RunResult {
  status: 'OK' | 'TIMEOUT' | 'MEMOUT' | 'ERROR' | 'UNAVAILABLE';
  stdout: string;
  stderr: string;
  timeMs: number;
}

/** One submission ready to run tests: compiled once when the language needs it, removed with dispose(). */
export interface PreparedRun {
  run(input: string, timeLimitMs: number, memoryKb: number): Promise<RunResult>;
  dispose(): Promise<void>;
}

// Wall-clock allowance for container start-up, so the limit measures the program, not Docker.
const STARTUP_GRACE_MS = 4000;
const COMPILE_LIMIT_MS = 30_000;
const COMPILE_MEMORY_MB = 768;
const MAX_OUTPUT = 64 * 1024;
const DEFAULT_MAX_PARALLEL = 2;
/** Exit status of `timeout` when it stops the program (128 + SIGTERM). */
const EXIT_TIMEOUT = 143;
const EXIT_KILLED = 137;

interface ContainerOptions {
  image: string;
  command: string[];
  input: string;
  sourceDir: string;
  /** Directory mounted at /out: writable while compiling, read-only while running tests. */
  outDir?: { path: string; writable: boolean };
  memoryMb: number;
  pids: number;
  limitMs: number;
  /** Size of the /tmp tmpfs in MB (default 64); compilers that keep a build cache there need more. */
  tmpMb?: number;
}

/**
 * Runs untrusted code in throw-away containers: no network, read-only root and source mount,
 * dropped capabilities, memory/CPU/process limits. Never executes code in the API process.
 */
@Injectable()
export class CodeRunnerService {
  private running = 0;
  private readonly waiting: (() => void)[] = [];
  /** Containers running at once (each limited to 1 CPU); the rest queue. RUNNER_MAX_PARALLEL, default 2. */
  private readonly maxParallel = Math.max(1, Number.parseInt(process.env['RUNNER_MAX_PARALLEL'] ?? '', 10) || DEFAULT_MAX_PARALLEL);

  /** Convenience for a single test; use prepare() when a submission runs several tests. */
  async run(language: Language, sourceCode: string, input: string, timeLimitMs: number, memoryKb: number): Promise<RunResult> {
    const prepared = await this.prepare(language, sourceCode);

    try {
      return await prepared.run(input, timeLimitMs, memoryKb);
    } finally {
      await prepared.dispose();
    }
  }

  /** Write the source and, for compiled languages, compile it once. A compile error is returned by every later run. */
  async prepare(language: Language, sourceCode: string): Promise<PreparedRun> {
    const spec: LanguageSpec = LANGUAGES[language];
    const root = join(tmpdir(), `tm-run-${randomUUID()}`);
    const sourceDir = join(root, 'src');
    const outDir = join(root, 'out');
    const cleanup = () => rm(root, { recursive: true, force: true });

    await mkdir(sourceDir, { recursive: true });
    await mkdir(outDir, { recursive: true });
    // The container user is not the API user: it must be able to write compiler output here.
    await chmod(outDir, 0o777);
    await writeFile(join(sourceDir, spec.file), sourceCode, 'utf8');

    let failure: RunResult | null = null;

    if (spec.compile) {
      const outcome = await this.container({
        image: spec.image,
        command: ['sh', '-c', spec.compile],
        input: '',
        sourceDir,
        outDir: { path: outDir, writable: true },
        memoryMb: COMPILE_MEMORY_MB,
        pids: 256,
        limitMs: COMPILE_LIMIT_MS,
        tmpMb: spec.compileTmpMb,
      });

      if (outcome.status === 'UNAVAILABLE') {
        failure = outcome;
      } else if (outcome.status !== 'OK') {
        const message = `${outcome.stderr}${outcome.stdout}`.trim();

        failure = { status: 'ERROR', stdout: '', stderr: `Lỗi biên dịch:\n${message.slice(0, 4000)}`, timeMs: 0 };
      }
    }

    return {
      run: (input, timeLimitMs, memoryKb) => {
        if (failure) {
          return Promise.resolve(failure);
        }

        const memoryMb = Math.max(16, Math.ceil(memoryKb / 1024));

        return this.container({
          image: spec.image,
          command: spec.run(Math.max(1, Math.ceil(timeLimitMs / 1000)), memoryMb),
          input,
          sourceDir,
          outDir: spec.compile ? { path: outDir, writable: false } : undefined,
          memoryMb: memoryMb + spec.extraMemoryMb,
          pids: spec.pids,
          limitMs: timeLimitMs + STARTUP_GRACE_MS,
        });
      },
      dispose: cleanup,
    };
  }

  /** Bounded concurrency: extra containers queue instead of starving the host. */
  private async container(options: ContainerOptions): Promise<RunResult> {
    if (this.running >= this.maxParallel) {
      const { promise, resolve } = Promise.withResolvers<void>();
      this.waiting.push(resolve);
      await promise;
    } else {
      this.running += 1;
    }

    try {
      return await this.spawnContainer(options);
    } finally {
      const next = this.waiting.shift();

      if (next) {
        next();
      } else {
        this.running -= 1;
      }
    }
  }

  private spawnContainer(options: ContainerOptions): Promise<RunResult> {
    const name = `tm-run-${randomUUID()}`;
    const args = [
      'run', '--rm', '-i', '--name', name,
      '--network', 'none',
      '--memory', `${options.memoryMb}m`, '--memory-swap', `${options.memoryMb}m`,
      '--cpus', '1', '--pids-limit', String(options.pids),
      '--read-only', '--tmpfs', `/tmp:rw,exec,nosuid,size=${options.tmpMb ?? 64}m`,
      '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
      '--user', '65534:65534',
      '-v', `${options.sourceDir}:/sandbox:ro`,
      ...(options.outDir ? ['-v', `${options.outDir.path}:/out:${options.outDir.writable ? 'rw' : 'ro'}`] : []),
      '-w', '/sandbox',
      options.image, ...options.command,
    ];

    const startedAt = Date.now();
    const { promise, resolve } = Promise.withResolvers<RunResult>();
    const child = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;

    const finish = (result: RunResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };

    const timer = setTimeout(() => {
      timedOut = true;
      // Killing the CLI would leave the container running; remove it explicitly.
      spawn('docker', ['rm', '-f', name], { stdio: 'ignore' }).on('error', () => undefined);
    }, options.limitMs);

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdout.length < MAX_OUTPUT) stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length < MAX_OUTPUT) stderr += chunk.toString('utf8');
    });
    // Docker could not even be started (missing executable, no permission): not a verdict on the candidate's program.
    child.on('error', (error) =>
      finish({ status: 'UNAVAILABLE', stdout: '', stderr: `Không thể khởi chạy dịch vụ thực thi mã: ${error.message}`, timeMs: 0 }),
    );
    child.on('close', (code) => {
      const output = { stdout: stdout.slice(0, MAX_OUTPUT), stderr: stderr.slice(0, MAX_OUTPUT), timeMs: Date.now() - startedAt };

      if (timedOut || code === EXIT_TIMEOUT) return finish({ status: 'TIMEOUT', ...output });
      if (code === EXIT_KILLED) return finish({ status: 'MEMOUT', ...output });
      // Exit codes 125-127 and a daemon/image message come from Docker itself, not from the candidate's program.
      if (code === 125 || code === 126 || code === 127 || /failed to connect to the docker api|error during connect|cannot connect to the docker|permission denied while trying to connect|unable to find image|no such image|pull access denied|error response from daemon|docker daemon/i.test(output.stderr)) {
        return finish({ status: 'UNAVAILABLE', ...output });
      }

      finish({ status: code === 0 ? 'OK' : 'ERROR', ...output });
    });

    child.stdin.on('error', () => undefined);
    child.stdin.end(options.input);

    return promise;
  }
}

/** Compare program output with the expected output, ignoring trailing whitespace per line and at the end. */
export function outputsMatch(actual: string, expected: string): boolean {
  const normalize = (text: string) => text.replace(/\r\n/g, '\n').split('\n').map((line) => line.trimEnd()).join('\n').trimEnd();

  return normalize(actual) === normalize(expected);
}
