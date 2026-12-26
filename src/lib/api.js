const KEY = "blogify_token";

export const getToken = () => sessionStorage.getItem(KEY);
export const setToken = (token) => (token ? sessionStorage.setItem(KEY, token) : sessionStorage.removeItem(KEY));

export async function api(path, { method = "GET", body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`/api/${path}`, { method, headers, body: body && JSON.stringify(body) });
  } catch {
    throw new Error("No connection. Check your internet and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    // Sessiya tugagan bo'lsa, login sahifasiga qaytariladi
    if (res.status === 401 && token) window.dispatchEvent(new Event("blogify:logout"));
    const error = new Error(data?.error || "Server error. Try again.");
    error.status = res.status;
    throw error;
  }
  return data;
}
