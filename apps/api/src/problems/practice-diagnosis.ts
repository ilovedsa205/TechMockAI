export type TestStatus = 'PASS' | 'FAIL' | 'ERROR' | 'TIMEOUT' | 'MEMOUT';

export interface DiagnosisInput {
  status: TestStatus;
  isSample: boolean;
  /** What a hidden test checks, from its label; empty for examples. */
  label: string | null;
  limitMs: number;
  expected: string;
  stdout: string;
  stderr: string;
}

const clip = (text: string, max = 80) => (text.length > max ? `${text.slice(0, max)}...` : text);
const lines = (text: string) => text.replace(/\r\n/g, '\n').trimEnd().split('\n').map((line) => line.trimEnd());
const squash = (text: string) => text.replace(/\s+/g, ' ').trim();

/**
 * A short explanation of why a test failed, written so that it never reveals the data of a hidden test:
 * examples are explained line by line, hidden tests only by category (empty output, formatting, case).
 */
export function diagnose(input: DiagnosisInput): string | null {
  const where = input.label ? ` (${input.label})` : '';

  switch (input.status) {
    case 'PASS':
      return null;
    case 'TIMEOUT':
      return `Chạy quá ${Math.round(input.limitMs / 1000)} giây${where}. Hãy dùng thuật toán có độ phức tạp tốt hơn; đối chiếu giới hạn n trong phần Ràng buộc với số phép tính chương trình thực hiện.`;
    case 'MEMOUT':
      return `Dùng quá nhiều bộ nhớ${where}. Tránh lưu những dữ liệu không cần thiết hoặc dùng cấu trúc gọn hơn.`;
    case 'ERROR': {
      if (input.stderr.startsWith('Lỗi biên dịch')) {
        return 'Chương trình không biên dịch được. Đọc thông báo lỗi ở cột Thực tế (Ví dụ 1) và sửa cú pháp.';
      }

      const last = input.stderr.trim().split('\n').at(-1) ?? '';

      return input.isSample
        ? `Chương trình dừng vì lỗi khi chạy${last ? `: ${clip(last, 120)}` : ''}. Kiểm tra chỉ số ngoài phạm vi, chuyển kiểu và việc đọc đúng định dạng đầu vào.`
        : `Chương trình dừng vì lỗi khi chạy${where}. Hãy thử dữ liệu nhỏ nhất, phần tử trùng nhau, giá trị âm hoặc rất lớn.`;
    }
    case 'FAIL': {
      if (input.stdout.trim() === '') {
        return 'Chương trình không in gì ra stdout. Hãy in kết quả bằng print, console.log, cout hoặc System.out.println.';
      }

      if (squash(input.stdout) === squash(input.expected)) {
        return 'Giá trị đúng nhưng định dạng khác: kiểm tra dấu cách và việc xuống dòng giữa các giá trị.';
      }

      if (input.stdout.trim().toLowerCase() === input.expected.trim().toLowerCase()) {
        return 'Kết quả đúng nhưng khác chữ hoa chữ thường: in đúng như đề bài yêu cầu.';
      }

      if (!input.isSample) {
        return `Kết quả sai${where}. Hãy tự thử dữ liệu nhỏ nhất, phần tử trùng nhau, giá trị âm và các điều kiện biên của đề.`;
      }

      const actual = lines(input.stdout);
      const wanted = lines(input.expected);

      if (actual.length !== wanted.length) {
        return `Số dòng in ra là ${actual.length}, cần ${wanted.length}. Kiểm tra vòng lặp in kết quả và dòng thừa hoặc thiếu.`;
      }

      const first = actual.findIndex((line, index) => line !== wanted[index]);

      const got = Number(actual[first]);
      const want = Number(wanted[first]);
      // A count that is out by exactly one is almost always an off-by-one in the loop bounds or in a "+ 1".
      const offByOne = Number.isInteger(got) && Number.isInteger(want) && Math.abs(got - want) === 1;

      return `Dòng ${first + 1} khác nhau: chương trình in "${clip(actual[first] ?? '')}" nhưng cần "${clip(wanted[first] ?? '')}".${offByOne ? ' Kết quả lệch đúng 1 đơn vị: kiểm tra chỗ cộng hoặc trừ 1 khi đếm hay tính độ dài, và điều kiện biên của vòng lặp.' : ''}`;
    }
  }
}
