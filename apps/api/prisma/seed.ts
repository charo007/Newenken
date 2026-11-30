/**
 * Carga inicial de datos: configuración, bolsas, categorías, productos y mixes.
 * Los datos salen de prisma/seed-data/catalog.json (importado del Excel original).
 *
 * Se ejecuta con:  npm run db:seed
 *
 * Se puede correr todas las veces que haga falta: nunca pisa lo que ya existe
 * (por ejemplo, un costo o un margen que se haya editado), solo crea lo que falta.
 */
import { readFileSync } from 'node:fs'
import { prisma } from '../src/lib/prisma.js'

interface CatalogProduct {
  name: string
  cost: number | null
  measure: 'WEIGHT' | 'UNIT'
}

interface Catalog {
  settings: {
    kiloMargin: number
    halfMargin: number
    quarterMargin: number
    unitMargin: number
    roundTo: number
  }
  supplies: { name: string; unitCost: number; addsToPrice: boolean }[]
  categories: { name: string; sortOrder: number; products: CatalogProduct[] }[]
  mixCategory: { name: string; sortOrder: number }
  mixes: { name: string; ingredients: string[] }[]
}

const catalog = JSON.parse(
  readFileSync(new URL('./seed-data/catalog.json', import.meta.url), 'utf-8'),
) as Catalog

async function main() {
  const created = { products: 0, mixes: 0 }

  await prisma.settings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, ...catalog.settings },
  })

  for (const supply of catalog.supplies) {
    await prisma.supply.upsert({ where: { name: supply.name }, update: {}, create: supply })
  }

  for (const entry of catalog.categories) {
    const category = await prisma.category.upsert({
      where: { name: entry.name },
      update: {},
      create: { name: entry.name, sortOrder: entry.sortOrder },
    })

    for (const product of entry.products) {
      const exists = await prisma.product.findFirst({ where: { name: product.name, categoryId: category.id } })
      if (exists) continue
      await prisma.product.create({
        data: {
          name: product.name,
          categoryId: category.id,
          type: 'SIMPLE',
          measure: product.measure,
          cost: product.cost,
          usesBag: product.measure === 'WEIGHT', // los productos por unidad ya vienen envasados
        },
      })
      created.products++
    }
  }

  const mixCategory = await prisma.category.upsert({
    where: { name: catalog.mixCategory.name },
    update: {},
    create: { name: catalog.mixCategory.name, sortOrder: catalog.mixCategory.sortOrder },
  })

  for (const mix of catalog.mixes) {
    let mixProduct = await prisma.product.findFirst({ where: { name: mix.name, categoryId: mixCategory.id } })
    if (!mixProduct) {
      mixProduct = await prisma.product.create({
        data: { name: mix.name, categoryId: mixCategory.id, type: 'MIX', measure: 'WEIGHT', usesBag: true },
      })
      created.mixes++
    }

    for (const ingredientName of mix.ingredients) {
      const ingredient = await prisma.product.findFirst({ where: { name: ingredientName, type: 'SIMPLE' } })
      if (!ingredient) throw new Error(`No existe el ingrediente "${ingredientName}" del mix "${mix.name}"`)
      await prisma.mixIngredient.upsert({
        where: { mixId_ingredientId: { mixId: mixProduct.id, ingredientId: ingredient.id } },
        update: {},
        create: { mixId: mixProduct.id, ingredientId: ingredient.id },
      })
    }
  }

  const totals = {
    categorías: await prisma.category.count(),
    productos: await prisma.product.count({ where: { type: 'SIMPLE' } }),
    mixes: await prisma.product.count({ where: { type: 'MIX' } }),
  }
  console.log(`Seed listo. Creados ahora: ${created.products} productos y ${created.mixes} mixes.`)
  console.log('Total en la base:', totals)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
