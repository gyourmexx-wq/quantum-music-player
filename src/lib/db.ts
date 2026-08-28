/**
 * IndexedDB helper for storing and retrieving audio files and metadata.
 * This makes imports from device memory fully persistent across page reloads.
 */

import { Track } from "../types";

const DB_NAME = "QuantumPlayerDB";
const DB_VERSION = 1;

let dbInstance: IDBDatabase | null = null;

/**
 * Initializes the IndexedDB database.
 */
export function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (dbInstance) {
      resolve(dbInstance);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      // Store track metadata
      if (!db.objectStoreNames.contains("tracks")) {
        db.createObjectStore("tracks", { keyPath: "id" });
      }
      
      // Store raw audio files/blobs separately for performance
      if (!db.objectStoreNames.contains("audioBlobs")) {
        db.createObjectStore("audioBlobs", { keyPath: "id" });
      }
    };

    request.onsuccess = (event) => {
      dbInstance = (event.target as IDBOpenDBRequest).result;
      resolve(dbInstance);
    };

    request.onerror = (event) => {
      console.error("IndexedDB initialization failed:", (event.target as IDBOpenDBRequest).error);
      reject((event.target as IDBOpenDBRequest).error);
    };
  });
}

/**
 * Saves a track's metadata and its raw audio file into IndexedDB.
 */
export async function saveLocalTrack(track: Track, audioFile: Blob): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(["tracks", "audioBlobs"], "readwrite");
    
    transaction.oncomplete = () => {
      resolve();
    };
    
    transaction.onerror = (event) => {
      reject((event.target as IDBTransaction).error);
    };

    // 1. Save track metadata (remove blob URL, which is temporary)
    const metadataToSave = {
      ...track,
      url: "", // Recreated dynamically on load
    };
    
    const trackStore = transaction.objectStore("tracks");
    trackStore.put(metadataToSave);

    // 2. Save raw audio blob
    const blobStore = transaction.objectStore("audioBlobs");
    blobStore.put({ id: track.id, file: audioFile });
  });
}

/**
 * Loads all saved local tracks, recreates Object URLs for them, and returns the Track objects.
 */
export async function loadSavedLocalTracks(): Promise<Track[]> {
  const db = await initDB();
  
  // 1. Get all track metadata
  const metadataList = await new Promise<any[]>((resolve, reject) => {
    const transaction = db.transaction("tracks", "readonly");
    const store = transaction.objectStore("tracks");
    const request = store.getAll();
    
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  if (metadataList.length === 0) {
    return [];
  }

  // 2. Fetch blobs and reconstruct tracks with fresh object URLs
  const tracks: Track[] = [];
  const transaction = db.transaction("audioBlobs", "readonly");
  const blobStore = transaction.objectStore("audioBlobs");

  for (const meta of metadataList) {
    try {
      const blobRecord = await new Promise<{ id: string; file: Blob } | null>((resolve, reject) => {
        const req = blobStore.get(meta.id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });

      if (blobRecord && blobRecord.file) {
        const objectUrl = URL.createObjectURL(blobRecord.file);
        tracks.push({
          ...meta,
          url: objectUrl,
        });
      }
    } catch (e) {
      console.error(`Failed to load audio blob for track ${meta.id}:`, e);
    }
  }

  return tracks;
}

/**
 * Deletes a local track from the DB.
 */
export async function deleteLocalTrack(trackId: string): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(["tracks", "audioBlobs"], "readwrite");
    
    transaction.oncomplete = () => resolve();
    transaction.onerror = (event) => reject((event.target as IDBTransaction).error);
    
    transaction.objectStore("tracks").delete(trackId);
    transaction.objectStore("audioBlobs").delete(trackId);
  });
}

/**
 * Updates an existing local track's metadata (e.g., adding downloaded lyrics) in IndexedDB.
 */
export async function updateLocalTrackMetadata(track: Track): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("tracks", "readwrite");
    
    transaction.oncomplete = () => resolve();
    transaction.onerror = (event) => reject((event.target as IDBTransaction).error);
    
    const trackStore = transaction.objectStore("tracks");
    // We omit the temporary blob URL from persistence
    const metadataToSave = {
      ...track,
      url: "",
    };
    trackStore.put(metadataToSave);
  });
}

/**
 * Clears all local tracks from IndexedDB.
 */
export async function clearAllLocalTracks(): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(["tracks", "audioBlobs"], "readwrite");
    
    transaction.oncomplete = () => resolve();
    transaction.onerror = (event) => reject((event.target as IDBTransaction).error);
    
    transaction.objectStore("tracks").clear();
    transaction.objectStore("audioBlobs").clear();
  });
}
