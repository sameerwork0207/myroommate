import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";
import app from "../server/app.js";
import Lead from "../server/models/Lead.js";
import Listing from "../server/models/Listing.js";
import User from "../server/models/User.js";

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
  then(resolve, reject) {
    return Promise.resolve(clone(document)).then(resolve, reject);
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

const installModelMocks = () => {
  mockMethod(User, "create", async (payload) => {
    const user = createBaseDocument(payload);
    data.users.push(user);
    return clone(user);
  });

  mockMethod(User, "find", (query = {}) =>
    createQueryChain(data.users.filter((user) => matchesQuery(user, query)))
  );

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

    return {
      select() {
        return Promise.resolve(listing ? clone(listing) : null);
      },
      then(resolve, reject) {
        return Promise.resolve(listing ? clone(listing) : null).then(resolve, reject);
      }
    };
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

  await runCase("users API supports create, filter, update, and delete", async () => {
    const createResponse = await request(app).post("/api/users").send({
      name: "Sam",
      phone: "1234567890",
      role: "owner"
    });

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.name, "Sam");

    const invalidCreateResponse = await request(app).post("/api/users").send({
      name: "Bad User",
      phone: "1234567890",
      role: "guest"
    });

    assert.equal(invalidCreateResponse.status, 400);

    const filteredResponse = await request(app).get("/api/users").query({
      role: "owner"
    });

    assert.equal(filteredResponse.status, 200);
    assert.equal(filteredResponse.body.length, 1);

    const userId = createResponse.body._id;

    const getResponse = await request(app).get(`/api/users/${userId}`);
    assert.equal(getResponse.status, 200);
    assert.equal(getResponse.body._id, userId);

    const updateResponse = await request(app).patch(`/api/users/${userId}`).send({
      role: "admin"
    });

    assert.equal(updateResponse.status, 200);
    assert.equal(updateResponse.body.role, "admin");

    const deleteResponse = await request(app).delete(`/api/users/${userId}`);
    assert.equal(deleteResponse.status, 200);
    assert.equal(deleteResponse.body.message, "User deleted successfully");
  });

  await runCase("listings API supports create, query filters, update, and delete", async () => {
    const owner = await User.create({
      name: "Owner",
      phone: "9999999999",
      role: "owner"
    });

    const createResponse = await request(app).post("/api/listings").send({
      title: "Sunny PG",
      rent: 15000,
      location: "Bangalore",
      amenities: ["Wifi", "Laundry"],
      images: ["https://example.com/1.jpg"],
      status: "approved",
      ownerId: owner._id
    });

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.status, "approved");

    const cheaperListing = await Listing.create({
      title: "Budget Stay",
      rent: 8000,
      location: "Bangalore",
      status: "pending",
      ownerId: owner._id
    });

    const otherOwner = await User.create({
      name: "Asha",
      phone: "8888888888",
      role: "owner"
    });

    await Listing.create({
      title: "Mumbai Flat",
      rent: 22000,
      location: "Mumbai",
      status: "rejected",
      ownerId: otherOwner._id
    });

    const filterResponse = await request(app).get("/api/listings").query({
      status: "pending",
      ownerId: owner._id,
      minRent: 7000,
      maxRent: 10000,
      search: "budget"
    });

    assert.equal(filterResponse.status, 200);
    assert.equal(filterResponse.body.length, 1);
    assert.equal(filterResponse.body[0]._id, cheaperListing._id);

    const invalidFilterResponse = await request(app).get("/api/listings").query({
      minRent: 20000,
      maxRent: 10000
    });

    assert.equal(invalidFilterResponse.status, 400);

    const listingId = createResponse.body._id;

    const getResponse = await request(app).get(`/api/listings/${listingId}`);
    assert.equal(getResponse.status, 200);
    assert.equal(getResponse.body._id, listingId);

    const updateResponse = await request(app).patch(`/api/listings/${listingId}`).send({
      rent: 16000,
      status: "pending"
    });

    assert.equal(updateResponse.status, 200);
    assert.equal(updateResponse.body.rent, 16000);
    assert.equal(updateResponse.body.status, "pending");

    const deleteResponse = await request(app).delete(`/api/listings/${listingId}`);
    assert.equal(deleteResponse.status, 200);
    assert.equal(deleteResponse.body.message, "Listing deleted successfully");
  });

  await runCase("leads API supports create, query filters, get, update, and delete", async () => {
    const listing = await Listing.create({
      title: "Room near campus",
      rent: 12000,
      location: "Delhi"
    });

    const createResponse = await request(app).post("/api/leads").send({
      name: "Riya",
      phone: "7777777777",
      listingId: listing._id,
      status: "New"
    });

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.listingId._id, listing._id);

    const invalidListingResponse = await request(app).post("/api/leads").send({
      name: "Wrong Listing",
      phone: "6666666666",
      listingId: new mongoose.Types.ObjectId().toString()
    });

    assert.equal(invalidListingResponse.status, 404);

    await Lead.create({
      name: "Arjun",
      phone: "5555555555",
      listingId: listing._id,
      status: "Contacted"
    });

    const filterResponse = await request(app).get("/api/leads").query({
      status: "Contacted",
      listingId: listing._id
    });

    assert.equal(filterResponse.status, 200);
    assert.equal(filterResponse.body.length, 1);
    assert.equal(filterResponse.body[0].status, "Contacted");

    const leadId = createResponse.body._id;

    const getResponse = await request(app).get(`/api/leads/${leadId}`);
    assert.equal(getResponse.status, 200);
    assert.equal(getResponse.body._id, leadId);

    const updateResponse = await request(app).patch(`/api/leads/${leadId}`).send({
      status: "Visit Scheduled"
    });

    assert.equal(updateResponse.status, 200);
    assert.equal(updateResponse.body.status, "Visit Scheduled");

    const deleteResponse = await request(app).delete(`/api/leads/${leadId}`);
    assert.equal(deleteResponse.status, 200);
    assert.equal(deleteResponse.body.message, "Lead deleted successfully");
  });

  console.log(`All backend API tests passed (${passed} cases).`);
} finally {
  restoreModelMocks();
}
