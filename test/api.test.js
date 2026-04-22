import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import app from "../server/app.js";
import Lead from "../server/models/Lead.js";
import Listing from "../server/models/Listing.js";
import User from "../server/models/User.js";

process.env.JWT_SECRET = "test-secret";

const originalMethods = new Map();

const data = {
  users: [],
  listings: [],
  leads: []
};

const clone = (value) => JSON.parse(JSON.stringify(value));

const matchesQuery = (document, query = {}) => {
  const entries = Object.entries(query);

  return entries.every(([key, value]) => {
    if (key === "$or") {
      return value.some((condition) => matchesQuery(document, condition));
    }

    const documentValue = document[key];

    if (value && typeof value === "object" && !Array.isArray(value)) {
      if (value.$regex !== undefined) {
        const regex = new RegExp(value.$regex, value.$options || "");
        return regex.test(String(documentValue || ""));
      }

      const gtePass = value.$gte === undefined || Number(documentValue) >= value.$gte;
      const ltePass = value.$lte === undefined || Number(documentValue) <= value.$lte;
      return gtePass && ltePass;
    }

    return String(documentValue) === String(value);
  });
};

const sortByCreatedAtDesc = (documents) =>
  [...documents].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

const findListing = (id) =>
  data.listings.find((listing) => String(listing._id) === String(id));

const populateLead = (lead) => {
  if (!lead) {
    return null;
  }

  return {
    ...clone(lead),
    listingId: clone(findListing(lead.listingId))
  };
};

const createQueryChain = (documents, { populateLeadListing = false } = {}) => ({
  populate() {
    return createQueryChain(
      populateLeadListing ? documents.map((document) => populateLead(document)) : documents,
      { populateLeadListing: false }
    );
  },
  select() {
    return Promise.resolve(documents[0] ? clone(documents[0]) : null);
  },
  sort() {
    return Promise.resolve(clone(sortByCreatedAtDesc(documents)));
  },
  then(resolve, reject) {
    return Promise.resolve(clone(documents)).then(resolve, reject);
  }
});

const createPopulateResult = (document, { populateLeadListing = false } = {}) => ({
  populate() {
    return Promise.resolve(
      populateLeadListing ? populateLead(document) : clone(document)
    );
  },
  select() {
    return Promise.resolve(document ? clone(document) : null);
  },
  then(resolve, reject) {
    return Promise.resolve(document ? clone(document) : null).then(resolve, reject);
  }
});

const rememberMethod = (model, methodName) => {
  const key = `${model.modelName}.${methodName}`;

  if (!originalMethods.has(key)) {
    originalMethods.set(key, model[methodName]);
  }
};

const mockMethod = (model, methodName, implementation) => {
  rememberMethod(model, methodName);
  model[methodName] = implementation;
};

const resetData = () => {
  data.users = [];
  data.listings = [];
  data.leads = [];
};

const createBaseDocument = (payload) => ({
  _id: new mongoose.Types.ObjectId().toString(),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...clone(payload)
});

const createTokenForUser = (user) =>
  jwt.sign(
    {
      sub: user._id,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

const installModelMocks = () => {
  mockMethod(User, "create", async (payload) => {
    const user = createBaseDocument(payload);
    data.users.push(user);
    return clone(user);
  });

  mockMethod(User, "find", (query = {}) =>
    createQueryChain(data.users.filter((user) => matchesQuery(user, query)))
  );

  mockMethod(User, "findOne", (query = {}) => {
    const user = data.users.find((entry) => matchesQuery(entry, query));

    return {
      select() {
        return Promise.resolve(user ? clone(user) : null);
      },
      then(resolve, reject) {
        return Promise.resolve(user ? clone(user) : null).then(resolve, reject);
      }
    };
  });

  mockMethod(User, "findById", async (id) => {
    const user = data.users.find((entry) => String(entry._id) === String(id));
    return user ? clone(user) : null;
  });

  mockMethod(User, "findByIdAndUpdate", async (id, payload) => {
    const index = data.users.findIndex((entry) => String(entry._id) === String(id));

    if (index === -1) {
      return null;
    }

    data.users[index] = {
      ...data.users[index],
      ...clone(payload),
      updatedAt: new Date().toISOString()
    };

    return clone(data.users[index]);
  });

  mockMethod(User, "findByIdAndDelete", async (id) => {
    const index = data.users.findIndex((entry) => String(entry._id) === String(id));

    if (index === -1) {
      return null;
    }

    const [deletedUser] = data.users.splice(index, 1);
    return clone(deletedUser);
  });

  mockMethod(Listing, "create", async (payload) => {
    const listing = createBaseDocument({
      amenities: [],
      images: [],
      status: "pending",
      ...payload
    });

    data.listings.push(listing);
    return clone(listing);
  });

  mockMethod(Listing, "find", (query = {}) =>
    createQueryChain(data.listings.filter((listing) => matchesQuery(listing, query)))
  );

  mockMethod(Listing, "findById", (id) => {
    const listing = data.listings.find((entry) => String(entry._id) === String(id));
    return createPopulateResult(listing);
  });

  mockMethod(Listing, "findByIdAndUpdate", async (id, payload) => {
    const index = data.listings.findIndex((entry) => String(entry._id) === String(id));

    if (index === -1) {
      return null;
    }

    data.listings[index] = {
      ...data.listings[index],
      ...clone(payload),
      updatedAt: new Date().toISOString()
    };

    return clone(data.listings[index]);
  });

  mockMethod(Listing, "findByIdAndDelete", async (id) => {
    const index = data.listings.findIndex((entry) => String(entry._id) === String(id));

    if (index === -1) {
      return null;
    }

    const [deletedListing] = data.listings.splice(index, 1);
    return clone(deletedListing);
  });

  mockMethod(Lead, "create", async (payload) => {
    const lead = createBaseDocument({
      status: "New",
      ...payload
    });

    data.leads.push(lead);

    return {
      ...clone(lead),
      populate() {
        return Promise.resolve(populateLead(lead));
      }
    };
  });

  mockMethod(Lead, "find", (query = {}) =>
    createQueryChain(data.leads.filter((lead) => matchesQuery(lead, query)), {
      populateLeadListing: true
    })
  );

  mockMethod(Lead, "findById", (id) => {
    const lead = data.leads.find((entry) => String(entry._id) === String(id));
    return createPopulateResult(lead, { populateLeadListing: true });
  });

  mockMethod(Lead, "findByIdAndUpdate", (id, payload) => {
    const index = data.leads.findIndex((entry) => String(entry._id) === String(id));

    if (index === -1) {
      return createPopulateResult(null, { populateLeadListing: true });
    }

    data.leads[index] = {
      ...data.leads[index],
      ...clone(payload),
      updatedAt: new Date().toISOString()
    };

    return createPopulateResult(data.leads[index], { populateLeadListing: true });
  });

  mockMethod(Lead, "findByIdAndDelete", async (id) => {
    const index = data.leads.findIndex((entry) => String(entry._id) === String(id));

    if (index === -1) {
      return null;
    }

    const [deletedLead] = data.leads.splice(index, 1);
    return clone(deletedLead);
  });
};

const restoreModelMocks = () => {
  for (const [key, originalMethod] of originalMethods.entries()) {
    const [modelName, methodName] = key.split(".");
    const model = { User, Listing, Lead }[modelName];
    model[methodName] = originalMethod;
  }
};

let passed = 0;

const runCase = async (name, fn) => {
  try {
    resetData();
    await fn();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    throw error;
  }
};

installModelMocks();

try {
  await runCase("GET / returns API running", async () => {
    const response = await request(app).get("/");
    assert.equal(response.status, 200);
    assert.equal(response.text, "API running");
  });

  await runCase("owner auth supports signup, login, forgot password, and me", async () => {
    const signupResponse = await request(app).post("/api/auth/signup").send({
      name: "Aman",
      phone: "1111111111",
      role: "owner",
      password: "secret123"
    });

    assert.equal(signupResponse.status, 201);
    assert.ok(signupResponse.body.token);
    assert.equal(signupResponse.body.user.role, "owner");
    assert.equal(signupResponse.body.user.password, undefined);

    const invalidSignupResponse = await request(app).post("/api/auth/signup").send({
      name: "Admin Signup",
      phone: "1111111112",
      role: "admin",
      password: "secret123"
    });

    assert.equal(invalidSignupResponse.status, 400);

    const loginResponse = await request(app).post("/api/auth/login").send({
      phone: "1111111111",
      password: "secret123"
    });

    assert.equal(loginResponse.status, 200);
    assert.ok(loginResponse.body.token);

    const meResponse = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${loginResponse.body.token}`);

    assert.equal(meResponse.status, 200);
    assert.equal(meResponse.body.user.phone, "1111111111");

    const forgotPasswordResponse = await request(app)
      .post("/api/auth/forgot-password")
      .send({ phone: "1111111111" });

    assert.equal(forgotPasswordResponse.status, 200);
    assert.ok(forgotPasswordResponse.body.resetToken);

    const resetPasswordResponse = await request(app)
      .post("/api/auth/reset-password")
      .send({
        phone: "1111111111",
        resetToken: forgotPasswordResponse.body.resetToken,
        newPassword: "newsecret123"
      });

    assert.equal(resetPasswordResponse.status, 200);
  });

  await runCase("admin manages users while public access is blocked", async () => {
    const admin = await User.create({
      name: "Admin User",
      phone: "1000000000",
      role: "admin",
      password: "secret123"
    });
    const adminToken = createTokenForUser(admin);

    const unauthorizedResponse = await request(app).get("/api/users");
    assert.equal(unauthorizedResponse.status, 401);

    const createResponse = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Owner User",
        phone: "1234567890",
        role: "owner",
        password: "secret123"
      });

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.role, "owner");

    const listResponse = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${adminToken}`);

    assert.equal(listResponse.status, 200);
    assert.equal(listResponse.body.length, 2);
  });

  await runCase("public visitors browse approved listings while owners manage their own", async () => {
    const owner = await User.create({
      name: "Owner",
      phone: "9999999999",
      role: "owner",
      password: "secret123"
    });
    const ownerToken = createTokenForUser(owner);

    const createResponse = await request(app)
      .post("/api/listings")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        title: "Sunny PG",
        rent: 15000,
        location: "Bangalore",
        amenities: ["Wifi", "Laundry"],
        images: ["https://example.com/1.jpg"]
      });

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.status, "pending");
    assert.equal(createResponse.body.ownerId, owner._id);

    await Listing.create({
      title: "Approved Stay",
      rent: 12000,
      location: "Delhi",
      status: "approved",
      ownerId: owner._id
    });

    const publicListingsResponse = await request(app).get("/api/listings");
    assert.equal(publicListingsResponse.status, 200);
    assert.equal(publicListingsResponse.body.length, 1);
    assert.equal(publicListingsResponse.body[0].status, "approved");

    const ownerListingsResponse = await request(app)
      .get(`/api/listings?ownerId=${owner._id}`)
      .set("Authorization", `Bearer ${ownerToken}`);

    assert.equal(ownerListingsResponse.status, 200);
    assert.equal(ownerListingsResponse.body.length, 2);

    const otherOwner = await User.create({
      name: "Other Owner",
      phone: "8888888888",
      role: "owner",
      password: "secret123"
    });
    const otherOwnerToken = createTokenForUser(otherOwner);

    const forbiddenUpdateResponse = await request(app)
      .patch(`/api/listings/${createResponse.body._id}`)
      .set("Authorization", `Bearer ${otherOwnerToken}`)
      .send({ rent: 17000 });

    assert.equal(forbiddenUpdateResponse.status, 403);
  });

  await runCase("public visitors can create leads but only admins manage them", async () => {
    const admin = await User.create({
      name: "Admin User",
      phone: "1000000000",
      role: "admin",
      password: "secret123"
    });
    const adminToken = createTokenForUser(admin);

    const listing = await Listing.create({
      title: "Room near campus",
      rent: 12000,
      location: "Delhi",
      status: "approved"
    });

    const createResponse = await request(app).post("/api/leads").send({
      name: "Riya",
      phone: "7777777777",
      listingId: listing._id
    });

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.listingId._id, listing._id);

    const publicLeadListResponse = await request(app).get("/api/leads");
    assert.equal(publicLeadListResponse.status, 401);

    const adminLeadListResponse = await request(app)
      .get("/api/leads")
      .set("Authorization", `Bearer ${adminToken}`);

    assert.equal(adminLeadListResponse.status, 200);
    assert.equal(adminLeadListResponse.body.length, 1);

    const updateResponse = await request(app)
      .patch(`/api/leads/${createResponse.body._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "Contacted" });

    assert.equal(updateResponse.status, 200);
    assert.equal(updateResponse.body.status, "Contacted");
  });

  console.log(`All backend API tests passed (${passed} cases).`);
} finally {
  restoreModelMocks();
}
