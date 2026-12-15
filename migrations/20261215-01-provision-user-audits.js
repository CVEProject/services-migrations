const indexes = {
  UserAudit: [
    [{ target_uuid: 1 }, { unique: true }],
    [{ uuid: 1 }, { unique: true }]
  ],
  UserAuditEntry: [
    [{ audit_uuid: 1, sequence: 1 }, { unique: true }],
    [{ audit_uuid: 1, timestamp: -1, sequence: 1 }, {}],
    [{ audit_uuid: 1, root_uuid: 1, org_uuid: 1, sequence: 1 }, {}]
  ],
  UserAuditPart: [
    [{ payload_uuid: 1, part_number: 1 }, { unique: true }]
  ]
}

module.exports = {
  async up (db) {
    for (const [name, definitions] of Object.entries(indexes)) {
      try {
        await db.createCollection(name)
      } catch (err) {
        if (err.code !== 48 && err.codeName !== 'NamespaceExists') throw err
      }
      const [info] = await db.listCollections({ name }).toArray()
      if (info.options?.capped || info.options?.expireAfterSeconds != null) {
        throw new Error('Audit collection must retain data indefinitely: ' + name)
      }
      const collection = db.collection(name)
      if ((await collection.indexes()).some(index => index.expireAfterSeconds != null)) {
        throw new Error('Audit collection contains a TTL index: ' + name)
      }
      for (const [key, options] of definitions) await collection.createIndex(key, options)
    }
  },

  async down () {
    // Committed history and its indexes survive application rollback.
  }
}
