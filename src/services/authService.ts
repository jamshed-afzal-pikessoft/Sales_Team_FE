export const googleSignIn = async () => {
  // Using standard redirect approach for generic backend handling if needed
  window.location.href = `${import.meta.env.VITE_API_BASE_URL}/auth/google/redirect`;
};

export const emailSignIn = async (email: string, pass: string) => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  } catch (error) {
    console.error('Error signing in with email/password:', error);
    throw error;
  }
};
