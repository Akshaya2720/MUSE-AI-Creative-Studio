// One local workspace per provider/mode. Wait for transaction commit before reload.
const db = new Promise((resolve, reject) => {
  const open = indexedDB.open("muse", 1);
  open.onupgradeneeded = () => open.result.createObjectStore("history");
  open.onsuccess = () => resolve(open.result);
  open.onerror = () => reject(open.error);
});
export async function historyStore(key, value) {
  const connection = await db;
  return new Promise((resolve, reject) => {
    const read = value === undefined;
    const tx = connection.transaction(
      "history",
      read ? "readonly" : "readwrite",
    );
    const store = tx.objectStore("history");
    const req = read ? store.get(key) : store.put(value, key);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}
