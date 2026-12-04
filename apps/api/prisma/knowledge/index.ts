import { arraysAndStrings } from './arrays-strings.js';
import { enriched } from './enrich.js';
import { dataStructures } from './data-structures.js';
import { databaseSql } from './database-sql.js';
import { gitProcess } from './git-process.js';
import { javascriptTypescript } from './javascript-typescript.js';
import { moreArraysStrings } from './more-arrays-strings.js';
import { moreDataStructures } from './more-data-structures.js';
import { moreJavascriptTypescript } from './more-javascript-typescript.js';
import { arraysAndStringsTerms } from './terms-arrays-strings.js';
import { dataStructuresTerms } from './terms-data-structures.js';
import { javascriptTypescriptTerms } from './terms-javascript-typescript.js';
import { checked } from './validate.js';
import { toKnowledge, type KnowledgeEntry, type KnowledgeSeed, type KnowledgeWithTerms } from './types.js';
import { webHttp } from './web-http.js';
import { knowledge as dp } from './topic-dp.js';
import { knowledge as graphs } from './topic-graphs.js';
import { knowledge as greedy } from './topic-greedy.js';
import { knowledge as matrix } from './topic-matrix.js';
import { knowledge as math } from './topic-math.js';
import { knowledge as recursion } from './topic-recursion.js';
import { knowledge as sortingSearch } from './topic-sorting_search.js';
import { knowledge as backendApi } from './topic-backend-api.js';
import { knowledge as behavioral } from './topic-behavioral.js';
import { knowledge as devopsTesting } from './topic-devops-testing.js';
import { knowledge as frontend } from './topic-frontend.js';
import { knowledge as oopPatterns } from './topic-oop-patterns.js';
import { knowledge as osNetwork } from './topic-os-network.js';
import { knowledge as security } from './topic-security.js';
import { knowledge as systemDesign } from './topic-system-design.js';
import { knowledge as cpp } from './topic-cpp.js';
import { knowledge as csharp } from './topic-csharp.js';
import { knowledge as java } from './topic-java.js';
import { knowledge as python } from './topic-python.js';

function withTerms(items: KnowledgeSeed[], terms: string[][][], topic: string): KnowledgeWithTerms[] {
  if (items.length !== terms.length) {
    throw new Error(`${topic}: ${items.length} câu hỏi nhưng ${terms.length} nhóm từ khóa.`);
  }

  return items.map((item, index) => ({ ...item, keyPointTerms: terms[index] ?? [] }));
}

function curated(base: KnowledgeWithTerms[], extra: KnowledgeEntry[], topic: string): KnowledgeWithTerms[] {
  return checked(enriched([...base, ...toKnowledge(extra)], topic), topic);
}

/** Knowledge items per topic name (the seeded topics), each key point with its match terms. */
export const knowledgeByTopic: Record<string, KnowledgeWithTerms[]> = {
  'Mảng và chuỗi': curated(withTerms(arraysAndStrings, arraysAndStringsTerms, 'Mảng và chuỗi'), moreArraysStrings, 'Mảng và chuỗi'),
  'Cấu trúc dữ liệu': curated(withTerms(dataStructures, dataStructuresTerms, 'Cấu trúc dữ liệu'), moreDataStructures, 'Cấu trúc dữ liệu'),
  'JavaScript và TypeScript': curated(
    withTerms(javascriptTypescript, javascriptTypescriptTerms, 'JavaScript và TypeScript'),
    moreJavascriptTypescript,
    'JavaScript và TypeScript',
  ),
  'Cơ sở dữ liệu và SQL': curated([], databaseSql, 'Cơ sở dữ liệu và SQL'),
  'Mạng và Web (HTTP, REST)': curated([], webHttp, 'Mạng và Web (HTTP, REST)'),
  'Git và quy trình phát triển': curated([], gitProcess, 'Git và quy trình phát triển'),
  'Đồ thị và cây': curated([], graphs, 'Đồ thị và cây'),
  'Quy hoạch động': curated([], dp, 'Quy hoạch động'),
  'Sắp xếp và tìm kiếm': curated([], sortingSearch, 'Sắp xếp và tìm kiếm'),
  'Tham lam và lịch trình': curated([], greedy, 'Tham lam và lịch trình'),
  'Ma trận và mô phỏng': curated([], matrix, 'Ma trận và mô phỏng'),
  'Toán và số học': curated([], math, 'Toán và số học'),
  'Đệ quy và quay lui': curated([], recursion, 'Đệ quy và quay lui'),
  'Backend và thiết kế API': curated([], backendApi, 'Backend và thiết kế API'),
  'Frontend (HTML, CSS, React)': curated([], frontend, 'Frontend (HTML, CSS, React)'),
  'OOP và design pattern': curated([], oopPatterns, 'OOP và design pattern'),
  'Kiểm thử, Docker và DevOps': curated([], devopsTesting, 'Kiểm thử, Docker và DevOps'),
  'Bảo mật ứng dụng': curated([], security, 'Bảo mật ứng dụng'),
  'Thiết kế hệ thống': curated([], systemDesign, 'Thiết kế hệ thống'),
  'Hệ điều hành và mạng máy tính': curated([], osNetwork, 'Hệ điều hành và mạng máy tính'),
  'Phỏng vấn hành vi và kỹ năng mềm': curated([], behavioral, 'Phỏng vấn hành vi và kỹ năng mềm'),
  Python: curated([], python, 'Python'),
  Java: curated([], java, 'Java'),
  'C# và .NET': curated([], csharp, 'C# và .NET'),
  'C++': curated([], cpp, 'C++'),
};
