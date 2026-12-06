export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

const authHeaders = (token, headers = {}) => ({
  ...headers,
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

async function readJson(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "Something went wrong");
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function getJson(path, token) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: authHeaders(token),
  });
  return readJson(response);
}

export async function postJson(path, body, token) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: authHeaders(token, { "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });

  return readJson(response);
}
