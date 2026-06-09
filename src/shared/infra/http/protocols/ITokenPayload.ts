export interface ITokenPayload {
  sub: string;
  name: string;
  role: 'ADMIN' | 'DOCTOR' | 'NURSE' | 'RECEPTIONIST' | 'PHARMACIST' | 'FINANCIAL' | 'PATIENT';
}
