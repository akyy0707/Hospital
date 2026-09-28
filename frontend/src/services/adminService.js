const API_URL = "http://localhost:5139/api/User";

async function handleResponse(response) {
  const contentType = response.headers.get("content-type");

  let data;

  if (contentType?.includes("application/json")) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    let message = "Có lỗi xảy ra.";

    if (typeof data === "string" && data) {
      message = data;
    } else if (data?.message) {
      message = data.message;
    } else if (data?.title) {
      message = data.title;
    }

    throw new Error(message);
  }

  return data;
}

function getToken() {
  return localStorage.getItem("token");
}

export async function getAllUsers() {
  const response = await fetch(API_URL, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
  });

  return handleResponse(response);
}

export async function changeUserRole(userId, role) {
  const response = await fetch(`${API_URL}/${userId}/role`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      role: role,
    }),
  });

  return handleResponse(response);
}

export async function setUserStatus(userId, isActive) {
  const response = await fetch(`${API_URL}/${userId}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      isActive: isActive,
    }),
  });

  return handleResponse(response);
}
