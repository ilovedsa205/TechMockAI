"use server";

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import type { AdminProblem, ProblemResult } from './types';

type Operation = 'create' | 'update' | 'status' | 'delete' | 'createTest' | 'updateTest' | 'deleteTest' | 'reorderTests' | 'setTestActive';
export async function mutateProblem(operation: Operation, id: string | undefined, body: unknown, testId?: string): Promise<ProblemResult> {
  await requireUser('ADMIN');
  let path = '/admin/problems';
  let method: string;
  switch (operation) {
    case 'create': method = 'POST'; break;
    case 'update': method = 'PUT'; path += `/${encodeURIComponent(id ?? '')}`; break;
    case 'status': method = 'PATCH'; path += `/${encodeURIComponent(id ?? '')}/status`; break;
    case 'delete': method = 'DELETE'; path += `/${encodeURIComponent(id ?? '')}`; break;
    case 'createTest': method = 'POST'; path += `/${encodeURIComponent(id ?? '')}/tests`; break;
    case 'updateTest': method = 'PUT'; path += `/${encodeURIComponent(id ?? '')}/tests/${encodeURIComponent(testId ?? '')}`; break;
    case 'setTestActive': method = 'PATCH'; path += `/${encodeURIComponent(id ?? '')}/tests/${encodeURIComponent(testId ?? '')}/active`; break;
    case 'reorderTests': method = 'PUT'; path += `/${encodeURIComponent(id ?? '')}/test-order`; break;
    case 'deleteTest': method = 'DELETE'; path += `/${encodeURIComponent(id ?? '')}/tests/${encodeURIComponent(testId ?? '')}`; break;
    default: return { errors: ['Thao tác không hợp lệ.'] };
  }
  try {
    const problem = await api<AdminProblem | undefined>(path, { method, auth: true, body });
    revalidatePath('/admin/problems');
    revalidatePath('/problems');
    if (id) revalidatePath(`/admin/problems/${id}`);
    return { problem, deleted: operation === 'delete' };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/login');
    return { errors: error instanceof ApiError ? error.messages : ['Không thể lưu thay đổi. Nội dung đang nhập được giữ nguyên.'] };
  }
}

export async function loadProblem(id: string): Promise<ProblemResult> {
  await requireUser('ADMIN');
  try {
    return { problem: await api<AdminProblem>(`/admin/problems/${encodeURIComponent(id)}`, { auth: true }) };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/login');
    return { errors: error instanceof ApiError ? error.messages : ['Không thể tải bài toán. Vui lòng thử lại.'] };
  }
}
