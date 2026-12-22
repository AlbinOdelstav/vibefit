import 'fake-indexeddb/auto';

// Real IndexedDB rejects values the structured clone algorithm cannot copy (e.g. Svelte $state proxies);
// fake-indexeddb is lenient. Make the fake strict so that class of bug fails in tests.
function strict(name: 'add' | 'put'): void {
  const orig = IDBObjectStore.prototype[name];
  IDBObjectStore.prototype[name] = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
    structuredClone(value);
    return orig.call(this, value, key);
  };
}
strict('add');
strict('put');
