import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { computePrices, effectiveMargins, mixCost } from './pricing.js'
import type { PricingProduct, PricingSettings } from './pricing.js'

const settings: PricingSettings = {
  kiloMargin: 30,
  halfMargin: 40,
  quarterMargin: 45,
  unitMargin: 30,
  roundTo: 0, // sin redondeo, para poder comparar con las cuentas a mano
}

const nuez: PricingProduct = { measure: 'WEIGHT', cost: 20400, usesBag: true }

describe('computePrices (productos por peso)', () => {
  it('calcula kilo, medio y cuarto con la bolsa (ejemplo de la documentación)', () => {
    assert.deepEqual(computePrices(nuez, settings, 170), { kilo: 26690, half: 14450, quarter: 7565 })
  })

  it('no suma la bolsa si el producto no la usa', () => {
    assert.deepEqual(computePrices({ ...nuez, usesBag: false }, settings, 170), {
      kilo: 26520,
      half: 14280,
      quarter: 7395,
    })
  })

  it('usa el margen propio del producto en lugar del general', () => {
    const prices = computePrices({ ...nuez, kiloMargin: 50 }, settings, 170)
    assert.equal(prices?.kilo, 30770) // 20400 × 1,50 + 170
    assert.equal(prices?.half, 14450) // el medio sigue con el margen general
  })

  it('redondea al múltiplo más cercano (la mitad hacia arriba)', () => {
    const prices = computePrices(nuez, { ...settings, roundTo: 10 }, 170)
    assert.deepEqual(prices, { kilo: 26690, half: 14450, quarter: 7570 }) // 7565 → 7570
  })

  it('redondea siempre hacia arriba si se pide', () => {
    const prices = computePrices(nuez, { ...settings, roundTo: 100 }, 170, 'up')
    assert.deepEqual(prices, { kilo: 26700, half: 14500, quarter: 7600 })
  })

  it('redondea a la centena: menos de 50 baja, más de 50 sube, 50 queda igual', () => {
    const prices = computePrices(nuez, { ...settings, roundTo: 10 }, 170, 'hundred')
    // 26.690 → 26.700 · 14.450 queda · 7.565 → 7.570 (decena, hacia arriba) → 7.600
    assert.deepEqual(prices, { kilo: 26700, half: 14450, quarter: 7600 })
  })

  it('en la centena, baja cuando lo que sobra es menos de 50', () => {
    const product: PricingProduct = { measure: 'WEIGHT', cost: 10000, usesBag: false }
    const flat = { ...settings, kiloMargin: 0, halfMargin: 0, quarterMargin: 0, roundTo: 10 }
    // 10.000 · 5.000 · 2.500 quedan; con costo 10.041: 10.050 queda · 5.030 → 5.000 · 2.520 → 2.500
    assert.deepEqual(computePrices(product, flat, 0, 'hundred'), { kilo: 10000, half: 5000, quarter: 2500 })
    assert.deepEqual(computePrices({ ...product, cost: 10041 }, flat, 0, 'hundred'), {
      kilo: 10050,
      half: 5000,
      quarter: 2500,
    })
  })

  it('en la centena no toca precios menores a $100', () => {
    const cheap: PricingProduct = { measure: 'UNIT', cost: 30, usesBag: false }
    assert.deepEqual(computePrices(cheap, { ...settings, unitMargin: 0, roundTo: 10 }, 0, 'hundred'), { unit: 30 })
  })

  it('devuelve null si el producto no tiene costo', () => {
    assert.equal(computePrices({ ...nuez, cost: null }, settings, 170), null)
  })

  it('no tiene errores de punto flotante con los centavos', () => {
    const prices = computePrices({ measure: 'WEIGHT', cost: '19.99', usesBag: false }, settings)
    assert.equal(prices?.kilo, 25.99) // 19,99 × 1,30 = 25,987 → 25,99
  })

  it('acepta objetos tipo Decimal (como los de Prisma)', () => {
    const cost = { toFixed: (places?: number) => (20400).toFixed(places) }
    const bag = { toFixed: (places?: number) => (170).toFixed(places) }
    assert.equal(computePrices({ ...nuez, cost }, settings, bag)?.kilo, 26690)
  })
})

describe('computePrices (productos por unidad)', () => {
  const miel: PricingProduct = { measure: 'UNIT', cost: 3525, usesBag: false }

  it('calcula solo el precio por unidad', () => {
    assert.deepEqual(computePrices(miel, settings), { unit: 4582.5 }) // 3525 × 1,30
  })

  it('redondea el precio por unidad', () => {
    assert.deepEqual(computePrices(miel, { ...settings, roundTo: 10 }), { unit: 4580 })
  })
})

describe('mixCost', () => {
  it('promedia los costos de los ingredientes (partes iguales)', () => {
    assert.equal(mixCost([30000, 20400, 24000, 45000, 3975]), '24675.0000')
  })

  it('el precio del mix sale del costo promedio', () => {
    const cost = mixCost([30000, 20400, 24000, 45000, 3975])
    const prices = computePrices({ measure: 'WEIGHT', cost, usesBag: true }, settings, 170)
    assert.equal(prices?.kilo, 32247.5) // 24675 × 1,30 + 170
  })

  it('devuelve null si falta el costo de un ingrediente o no hay ingredientes', () => {
    assert.equal(mixCost([1000, null, 3000]), null)
    assert.equal(mixCost([]), null)
  })
})

describe('effectiveMargins', () => {
  it('usa los generales si el producto no tiene propios', () => {
    assert.deepEqual(effectiveMargins(nuez, settings), { kilo: 30, half: 40, quarter: 45, unit: 30, custom: false })
  })

  it('marca el producto como personalizado si tiene algún margen propio', () => {
    const margins = effectiveMargins({ ...nuez, quarterMargin: 60 }, settings)
    assert.equal(margins.quarter, 60)
    assert.equal(margins.kilo, 30)
    assert.equal(margins.custom, true)
  })
})
