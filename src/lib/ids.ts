import { ulid } from 'ulid'

/** Time-sortable, client-generated ID used for every record. */
export const newId = (): string => ulid()
