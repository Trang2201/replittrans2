const otpStore = new Map<number, { otp: string; expires: Date }>();

export function setOtp(id_taikhoan: number, otp: string) {
  const expires = new Date(Date.now() + 10 * 60 * 1000);
  otpStore.set(id_taikhoan, { otp, expires });
}

export function verifyOtp(id_taikhoan: number, otp: string): boolean {
  const entry = otpStore.get(id_taikhoan);
  if (!entry) return false;
  if (new Date() > entry.expires) {
    otpStore.delete(id_taikhoan);
    return false;
  }
  if (entry.otp !== otp) return false;
  otpStore.delete(id_taikhoan);
  return true;
}

export function clearOtp(id_taikhoan: number) {
  otpStore.delete(id_taikhoan);
}
