import fs from 'node:fs'
import path from 'node:path'
import { readJson, writeJsonAtomic } from './json-store.js'

export function readUsers(dir) {
  let names
  try {
    names = fs.readdirSync(dir)
  } catch (error) {
    if (error.code === 'ENOENT') return {}
    throw error
  }
  const users = {}
  for (const name of names) {
    if (!name.endsWith('.json')) continue
    const profile = readJson(path.join(dir, name), null)
    if (profile && typeof profile === 'object' && profile.uid) {
      users[String(profile.uid)] = profile
    }
  }
  return users
}

export function writeUser(dir, profile) {
  const uid = String(profile.uid)
  writeJsonAtomic(path.join(dir, `${uid}.json`), profile)
}
