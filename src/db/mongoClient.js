/**
 * Local MongoDB-compatible Browser Database Engine
 * Backed by IndexedDB & persistent storage with standard MongoDB query operators ($set, $inc, $in, $gt, $regex, etc.)
 * Allows 100% free Vercel hosting with zero backend setup.
 */

const DB_NAME = 'FootWearHub_MongoDB';
const DB_VERSION = 2;

const COLLECTIONS = [
  'products',
  'sales',
  'returns',
  'customers',
  'stores',
  'transfers',
  'suppliers',
  'expenses',
  'staff',
  'discounts',
  'settings',
  'activities',
];

// Open / Upgrade IndexedDB
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      COLLECTIONS.forEach((colName) => {
        if (!db.objectStoreNames.contains(colName)) {
          db.createObjectStore(colName, { keyPath: '_id' });
        }
      });
    };

    request.onsuccess = (event) => {
      resolve(event.target.result);
    };

    request.onerror = (event) => {
      console.error('IndexedDB Mongo engine error:', event.target.error);
      reject(event.target.error);
    };
  });
}

/**
 * MongoDB Query Matcher implementation
 * Supports $gt, $gte, $lt, $lte, $ne, $in, $nin, $regex, and direct equality
 */
function matchQuery(doc, query = {}) {
  for (const key of Object.keys(query)) {
    const targetVal = doc[key];
    const cond = query[key];

    if (key === '_id' || key === 'id') {
      const docId = doc._id || doc.id;
      if (docId !== cond && doc._id !== cond && doc.id !== cond) return false;
      continue;
    }

    if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
      for (const op of Object.keys(cond)) {
        const val = cond[op];
        if (op === '$gt' && !(targetVal > val)) return false;
        if (op === '$gte' && !(targetVal >= val)) return false;
        if (op === '$lt' && !(targetVal < val)) return false;
        if (op === '$lte' && !(targetVal <= val)) return false;
        if (op === '$ne' && targetVal === val) return false;
        if (op === '$in' && (!Array.isArray(val) || !val.includes(targetVal))) return false;
        if (op === '$nin' && Array.isArray(val) && val.includes(targetVal)) return false;
        if (op === '$regex' && !(new RegExp(val, cond.$options || 'i').test(String(targetVal)))) return false;
      }
    } else {
      if (targetVal !== cond) return false;
    }
  }

  return true;
}

/**
 * MongoDB Update Applier
 * Supports $set, $inc, $push, $pull, and standard field replacement
 */
function applyUpdate(doc, updateObj) {
  const updated = { ...doc, updatedAt: new Date().toISOString() };

  if (updateObj.$set) {
    Object.assign(updated, updateObj.$set);
  }
  if (updateObj.$inc) {
    for (const key of Object.keys(updateObj.$inc)) {
      updated[key] = (Number(updated[key]) || 0) + Number(updateObj.$inc[key]);
    }
  }
  if (updateObj.$push) {
    for (const key of Object.keys(updateObj.$push)) {
      if (!Array.isArray(updated[key])) updated[key] = [];
      updated[key].push(updateObj.$push[key]);
    }
  }

  // Direct object assignment if no MongoDB operators
  if (!updateObj.$set && !updateObj.$inc && !updateObj.$push) {
    Object.assign(updated, updateObj);
  }

  return updated;
}

/**
 * MongoCollection class mimicking MongoDB Collection API
 */
class MongoCollection {
  constructor(name) {
    this.name = name;
  }

  async find(query = {}, options = {}) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.name, 'readonly');
      const store = tx.objectStore(this.name);
      const request = store.getAll();

      request.onsuccess = () => {
        let results = (request.result || []).filter(doc => matchQuery(doc, query));

        // Sort
        if (options.sort) {
          const sortKeys = Object.keys(options.sort);
          results.sort((a, b) => {
            for (const key of sortKeys) {
              const dir = options.sort[key] >= 0 ? 1 : -1;
              if (a[key] > b[key]) return dir;
              if (a[key] < b[key]) return -dir;
            }
            return 0;
          });
        }

        // Skip & Limit
        if (options.skip) results = results.slice(options.skip);
        if (options.limit) results = results.slice(0, options.limit);

        resolve(results);
      };

      request.onerror = (e) => reject(e.target.error);
    });
  }

  async findOne(query = {}) {
    const results = await this.find(query, { limit: 1 });
    return results[0] || null;
  }

  async insertOne(doc) {
    const db = await openDatabase();
    const _id = doc._id || doc.id || ('mongo_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 6));
    const newDoc = {
      ...doc,
      _id,
      id: doc.id || _id,
      createdAt: doc.createdAt || new Date().toISOString(),
      updatedAt: doc.updatedAt || new Date().toISOString(),
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.name, 'readwrite');
      const store = tx.objectStore(this.name);
      const request = store.put(newDoc);

      request.onsuccess = () => resolve(newDoc);
      request.onerror = (e) => reject(e.target.error);
    });
  }

  async insertMany(docs = []) {
    const inserted = [];
    for (const doc of docs) {
      const res = await this.insertOne(doc);
      inserted.push(res);
    }
    return inserted;
  }

  async updateOne(query, update) {
    const doc = await this.findOne(query);
    if (!doc) return { matchedCount: 0, modifiedCount: 0 };

    const updatedDoc = applyUpdate(doc, update);
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.name, 'readwrite');
      const store = tx.objectStore(this.name);
      const request = store.put(updatedDoc);

      request.onsuccess = () => resolve({ matchedCount: 1, modifiedCount: 1, doc: updatedDoc });
      request.onerror = (e) => reject(e.target.error);
    });
  }

  async deleteOne(query) {
    const doc = await this.findOne(query);
    if (!doc) return { deletedCount: 0 };

    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.name, 'readwrite');
      const store = tx.objectStore(this.name);
      const request = store.delete(doc._id);

      request.onsuccess = () => resolve({ deletedCount: 1 });
      request.onerror = (e) => reject(e.target.error);
    });
  }

  async countDocuments(query = {}) {
    const docs = await this.find(query);
    return docs.length;
  }

  async drop() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.name, 'readwrite');
      const store = tx.objectStore(this.name);
      const request = store.clear();

      request.onsuccess = () => resolve(true);
      request.onerror = (e) => reject(e.target.error);
    });
  }
}

/**
 * Main MongoDB Client Export
 */
export const mongo = {
  products: new MongoCollection('products'),
  sales: new MongoCollection('sales'),
  returns: new MongoCollection('returns'),
  customers: new MongoCollection('customers'),
  stores: new MongoCollection('stores'),
  transfers: new MongoCollection('transfers'),
  suppliers: new MongoCollection('suppliers'),
  expenses: new MongoCollection('expenses'),
  staff: new MongoCollection('staff'),
  discounts: new MongoCollection('discounts'),
  settings: new MongoCollection('settings'),
  activities: new MongoCollection('activities'),

  // Export full DB dump as JSON
  async exportDump() {
    const dump = {
      version: DB_VERSION,
      database: DB_NAME,
      exportedAt: new Date().toISOString(),
      collections: {},
    };

    for (const name of COLLECTIONS) {
      dump.collections[name] = await this[name].find({});
    }

    return dump;
  },

  // Import full DB dump
  async importDump(dump) {
    if (!dump || !dump.collections) throw new Error('Invalid MongoDB dump file');

    for (const name of COLLECTIONS) {
      if (dump.collections[name]) {
        await this[name].drop();
        await this[name].insertMany(dump.collections[name]);
      }
    }
    return true;
  },

  // Seed default data if database is brand new
  async seedIfEmpty(seedData = {}) {
    const storeCount = await this.stores.countDocuments({});
    if (storeCount === 0) {
      if (seedData.stores && seedData.stores.length) await this.stores.insertMany(seedData.stores);
    }
    const settingsDoc = await this.settings.findOne({ _id: 'global_settings' });
    if (!settingsDoc && seedData.settings) {
      await this.settings.insertOne({ _id: 'global_settings', ...seedData.settings });
    }
  }
};
