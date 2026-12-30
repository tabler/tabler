// Demo-data access for photos.json. Pages and docs examples pick a photo by its
// position in the file, so no page holds a file name: when the photo set is
// replaced, only photos.json changes. The json→Photo assertion lives here, once.
import photosData from '../data/photos.json'
import { requireIndex } from './array'
import { staticPath } from './assets'

export interface Photo {
  /** short description of the picture, used as alt text and caption */
  title: string
  tags: string
  width: number
  height: number
  /** file name inside shared/static/photos */
  file: string
  horizontal: boolean
}

export interface PhotoWithSrc extends Photo {
  /** url of the file, relative to the static base of the app that renders it */
  src: string
}

export const photos = photosData as Photo[]

/** Photo at the given position in photos.json, with its url. Throws when the position is empty. */
export function photoAt(index: number): PhotoWithSrc {
  const photo = requireIndex(photos, index)
  return { ...photo, src: staticPath(`photos/${photo.file}`) }
}
