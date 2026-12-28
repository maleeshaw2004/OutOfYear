import api from "../../../lib/api";

const path = "/manager/technician-directory";

export async function listTechnicians() {
  const { data } = await api.get(path);
  return data;
}

export async function listTechnicianProperties() {
  const { data } = await api.get(path + "/properties");
  return data;
}

export function createTechnician(form, certificate) {
  const body = new FormData();
  for (const [key, value] of Object.entries(form)) {
    if (key === "skills") {
      value.forEach(skill => body.append("skills", skill));
    } else {
      body.append(key, value);
    }
  }
  body.append("qualificationDocument", certificate);
  return api.post(path, body, { headers: { "Content-Type": undefined } });
}
