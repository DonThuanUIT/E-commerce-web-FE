import { useMutation } from '@tanstack/react-query';
import { returnService } from '../services/returnService';
import type { ReturnCommand } from '../types/returnType';
import { toEvidenceUrl } from '../utils/returnEvidence';

export function useCreateReturn() {
  return useMutation({
    mutationFn: async ({
      command,
      evidence,
    }: {
      command: Omit<ReturnCommand, 'imageUrls'>;
      evidence: File[];
    }) => {
      const imageUrls = await Promise.all(evidence.map(toEvidenceUrl));
      return returnService.create({ ...command, imageUrls });
    },
  });
}
