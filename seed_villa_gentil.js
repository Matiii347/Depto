// Idempotent seed for the "Residencial Villa Gentil" apartment.
// Safe to run multiple times: skips the property if it already exists.
const fs = require('fs');
const path = require('path');
const db = require('./db');

const NOMBRE = 'Departamento en Residencial Villa Gentil';
const FOLDER = 'imgResidencialGentil';
const COVER = 'WhatsApp Image 2026-10-11 at 8.15.51 PM (1).jpeg';
const EXCLUDED = ['WhatsApp Image 2026-10-11 at 8.15.50 PM (1).jpeg']; // unit marker photo

async function seedVillaGentil() {
  const exists = await db.query('SELECT id FROM propiedades WHERE nombre = $1', [NOMBRE]);
  if (exists.rows.length > 0) {
    console.log(`Villa Gentil already exists (id ${exists.rows[0].id}). Skipping.`);
    return;
  }

  const files = fs.readdirSync(path.join(__dirname, 'public', FOLDER))
    .filter(f => /\.(jpe?g|png|webp)$/i.test(f) && !EXCLUDED.includes(f))
    .sort((a, b) => (a === COVER ? -1 : b === COVER ? 1 : a.localeCompare(b, undefined, { numeric: true })));

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const res = await client.query(`
      INSERT INTO propiedades (nombre, descripcion, ubicacion, capacidad_personas, precio_base_noche, tasa_limpieza, moneda, activo)
      VALUES ($1, $2, $3, 5, 130.00, 300.00, 'R$', true) RETURNING id`, [
      NOMBRE,
      'Departamento completo en Praia dos Ingleses, ideal para vacacionar frente a la playa. Cuenta con 2 dormitorios cómodos, 2 baños, cocina totalmente equipada, sala de estar con ventilación natural, wifi, lavandería y cochera cubierta. Disfrutá de una ubicación estratégica, a pocos minutos de la playa y del centro, con ambiente tranquilo para familias o grupos de amigos.',
      'Praia dos Ingleses, Florianópolis, Santa Catarina, Brasil'
    ]);
    const propId = res.rows[0].id;
    for (const f of files) {
      await client.query(
        'INSERT INTO fotos_propiedad (propiedad_id, url_imagen, es_principal) VALUES ($1, $2, $3)',
        [propId, `/${FOLDER}/${f}`, f === COVER]
      );
    }
    await client.query('COMMIT');
    console.log(`Villa Gentil seeded with id ${propId} and ${files.length} photos.`);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

module.exports = seedVillaGentil;

if (require.main === module) {
  seedVillaGentil()
    .then(() => db.pool.end())
    .catch(e => { console.error('Villa Gentil seed failed:', e.message); process.exit(1); });
}
