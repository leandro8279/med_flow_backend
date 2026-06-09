export interface lLoginAttemptRepository {
  create(params: lLoginAttemptRepository.CreateParams): Promise<void>;
}

export namespace lLoginAttemptRepository {
  export type CreateParams = {
    cpf: string;
    userId?: string;
    success: boolean;
    ipAddress: string;
    userAgent: string;
  };
}
