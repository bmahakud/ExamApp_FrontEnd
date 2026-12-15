import { api } from '../hooks/useApi';
import { normalizeShareUrl } from './urlUtils';

export type ExamInstituteId = number | string | null | undefined;

export async function fetchExamInstituteSubdomain(instituteId: ExamInstituteId): Promise<string | null> {
  if (!instituteId || !/^\d+$/.test(String(instituteId))) return null;
  try {
    const { data } = await api.get<{ id: number; subdomain?: string | null; is_active: boolean }>(
      `/auth/institutes/${instituteId}/`,
    );
    return data.is_active && String(data.id) === String(instituteId) ? data.subdomain ?? null : null;
  } catch {
    return null;
  }
}

export async function fetchPublicExamShareUrl(examId: number, instituteId: ExamInstituteId): Promise<string> {
  const [{ data }, subdomain] = await Promise.all([
    api.get<{ share_url: string }>(`/exams/exams/${examId}/public-link/`),
    fetchExamInstituteSubdomain(instituteId),
  ]);
  const link = normalizeShareUrl(data.share_url, subdomain);
  if (!link) throw new Error('Public link is unavailable.');
  return link;
}
