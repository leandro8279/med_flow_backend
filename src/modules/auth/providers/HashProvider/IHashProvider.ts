export interface IHashProvider {
  generateHash(payload: string, salt?: string): Promise<string>;

  compareHash(payload: string, hashed: string): Promise<boolean>;
}
