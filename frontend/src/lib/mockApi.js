const key = "fixora-frontend-data";

const initial = {
  users: [
    { id: 1, firstName: "Demo", lastName: "Manager", username: "manager", password: "demo123", email: "manager@example.com", role: "PROPERTY_MANAGER" },
    { id: 2, firstName: "Demo", lastName: "Resident", username: "resident", password: "demo123", email: "resident@example.com", role: "RESIDENT" },
  ],
  properties: [{ id: 1, propertyName: "Sample Hostel", address: "1 Main Street", city: "Colombo" }],
  units: [{ unitId: 1, id: 1, floorId: 1, unitNumber: "101", unitType: "STANDARD", propertyName: "Sample Hostel", buildingName: "Main Building", floorName: "First Floor", availabilityStatus: "AVAILABLE" }],
  applications: [],
};

function read() {
  try { return JSON.parse(localStorage.getItem(key)) || structuredClone(initial); }
  catch { return structuredClone(initial); }
}

function save(data) { localStorage.setItem(key, JSON.stringify(data)); }

function fail(message, status = 400) {
  return Promise.reject({ response: { status, data: { message } } });
}

export async function mockRequest(config) {
  const data = read();
  const path = config.url.replace(/^.*\/api/, "").split("?")[0];
  const method = config.method.toLowerCase();
  const body = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
  const current = data.users.find(user => user.id === JSON.parse(localStorage.getItem("user") || "null")?.id);
  let result;

  if (path === "/auth/login" && method === "post") {
    const user = data.users.find(item => item.username === body.username && item.password === body.password);
    if (!user) return fail("Invalid username or password.", 401);
    result = { ...user, token: `demo-${user.id}` };
    delete result.password;
  } else if (path.startsWith("/auth/register") && method === "post") {
    if (data.users.some(user => user.username === body.username)) return fail("Username already exists.");
    const role = path.endsWith("/resident") ? "RESIDENT" : "PROPERTY_MANAGER";
    const user = { ...body, id: Date.now(), role };
    data.users.push(user);
    if (role === "PROPERTY_MANAGER") {
      data.properties.push({ id: Date.now(), propertyName: body.propertyName, address: body.address, city: body.city });
    } else {
      data.applications.push({ ...body, applicationId: Date.now(), userId: user.id, propertyName: data.properties.find(p => p.id === body.propertyId)?.propertyName, unitNumber: data.units.find(u => u.id === body.unitId)?.unitNumber, applicationStatus: "PENDING" });
    }
    result = { message: "Registration submitted successfully." };
  } else if (path === "/public/properties" && method === "get") {
    result = data.properties;
  } else if (/^\/public\/properties\/\d+\/units$/.test(path) && method === "get") {
    result = data.units;
  } else if (path === "/manager/resident-applications/pending" && method === "get") {
    result = data.applications.filter(a => a.applicationStatus === "PENDING");
  } else if (/^\/manager\/resident-applications\/\d+\/(approve|reject)$/.test(path) && method === "put") {
    const [, id, action] = path.match(/applications\/(\d+)\/(approve|reject)/);
    const application = data.applications.find(a => a.applicationId === Number(id));
    if (!application) return fail("Application not found.", 404);
    application.applicationStatus = action === "approve" ? "APPROVED" : "REJECTED";
    result = { message: `Application ${application.applicationStatus.toLowerCase()}.` };
  } else if (path === "/manager/units" && method === "get") {
    result = data.units;
  } else if (path === "/manager/units" && method === "post") {
    const id = Date.now();
    data.units.push({ ...body, id, unitId: id, propertyName: data.properties[0]?.propertyName || "Sample Property", buildingName: "Main Building", floorName: `Floor ${body.floorId}`, availabilityStatus: "AVAILABLE" });
    result = { message: "Unit added successfully." };
  } else if (/^\/manager\/units\/\d+/.test(path)) {
    const id = Number(path.split("/")[3]);
    const unit = data.units.find(item => item.unitId === id);
    if (!unit) return fail("Unit not found.", 404);
    if (method === "delete") data.units = data.units.filter(item => item.unitId !== id);
    else if (method === "put") Object.assign(unit, body, { floorName: `Floor ${body.floorId}` });
    else if (method === "patch") unit.availabilityStatus = path.endsWith("/hold") ? "ON_HOLD" : "AVAILABLE";
    result = { message: "Unit updated successfully." };
  } else if (path === "/resident/dashboard/my-properties" && method === "get") {
    result = data.applications.filter(a => a.userId === current?.id && a.applicationStatus === "APPROVED").map(a => ({ ...a, ...data.properties.find(p => p.id === a.propertyId), ...data.units.find(u => u.id === a.unitId) }));
  } else {
    return fail(`No frontend data for ${method.toUpperCase()} ${path}.`, 404);
  }

  save(data);
  return { data: result, status: 200, statusText: "OK", headers: {}, config };
}
