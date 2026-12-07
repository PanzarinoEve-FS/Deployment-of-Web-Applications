import { describe, expect, test } from 'vitest'
import {
  COLOR_TYPES,
  checkColorForm,
  checkPalletteForm,
  colorBody,
  colorFormValues,
  colorTypeChoices,
  formErrorsFrom,
  palletteBody,
  palletteFormValues,
  splitColorTypes,
} from '../utils/collectionRules'

const goodPallette = { name: 'Sunset', Description: 'Warm colors', colorTypes: ['red', 'orange'], hexcodes: ['#ff4500', 'FFA500'] }
const goodColor = { name: 'Teal', colorType: ['blue', 'green'], hexcode: '#40e0d0', opacity: 80, pallette: 'a1' }

describe('pallette rules', () => {
  test('a filled in pallette has no errors, and the body is trimmed with empty hex codes left out', () => {
    expect(checkPalletteForm(goodPallette)).toEqual({})
    expect(palletteBody({ ...goodPallette, name: '  Sunset ', hexcodes: ['#ff4500', '  ', 'FFA500'] })).toEqual({
      name: 'Sunset',
      Description: 'Warm colors',
      colorTypes: 'red, orange',
      hexcodes: ['#ff4500', 'FFA500'],
    })
  })

  test('the same limits as the server model', () => {
    const errors = checkPalletteForm({ name: 'S', Description: '', colorTypes: [], hexcodes: ['#ff4500', 'nope'] })
    expect(errors).toEqual({
      name: 'Name must be at least 2 characters',
      Description: 'Description is required',
      colorTypes: 'Pick at least one color type',
      hexcodes: 'Every hex code needs 6 hex digits, like #ff4500',
    })
    expect(checkPalletteForm({ ...goodPallette, name: 'x'.repeat(31), hexcodes: ['  '] })).toEqual({
      name: 'Name must be 30 characters or fewer',
      hexcodes: 'Add at least one hex code',
    })
  })

  test('a pallette can have as many color types as it likes', () => {
    expect(checkPalletteForm({ ...goodPallette, colorTypes: [...COLOR_TYPES] })).toEqual({})
    expect(palletteBody({ ...goodPallette, colorTypes: ['red', 'white', 'black'] }).colorTypes).toBe('red, white, black')
  })

  test('a new pallette starts with one hex code, and an existing one with its own fields', () => {
    expect(palletteFormValues(null)).toEqual({ name: '', Description: '', colorTypes: [], hexcodes: ['#ff4500'] })
    expect(palletteFormValues({ name: 'Ocean', Description: 'Blues', colorTypes: 'Blue, Green', hexcodes: ['#006994'], NumberofColors: 1 })).toEqual({
      name: 'Ocean',
      Description: 'Blues',
      colorTypes: ['blue', 'green'],
      hexcodes: ['#006994'],
    })
  })

  test('splitColorTypes turns the saved string into the types to pick', () => {
    expect(splitColorTypes('Red, White, Black')).toEqual(['red', 'white', 'black'])
    expect(splitColorTypes(' red,,RED , teal ')).toEqual(['red', 'teal'])
    expect(splitColorTypes(undefined)).toEqual([])
  })

  test("a type that isn't one of the 10 stays a choice, so saving doesn't lose it", () => {
    expect(colorTypeChoices(['red', 'teal'])).toEqual([...COLOR_TYPES, 'teal'])
    expect(colorTypeChoices(['red'])).toEqual(COLOR_TYPES)
  })
})

describe('color rules', () => {
  test('a filled in color has no errors, and the body has the right types', () => {
    expect(checkColorForm(goodColor)).toEqual({})
    expect(colorBody({ ...goodColor, name: ' Teal ' })).toEqual(goodColor)
  })

  test('1 or 2 different color types, a 6-digit hex code, opacity 0 to 100, and a pallette', () => {
    expect(checkColorForm({ name: '', colorType: [], hexcode: '#12345', opacity: 101, pallette: '' })).toEqual({
      name: 'Name is required',
      colorType: 'Pick 1 or 2 color types',
      hexcode: 'Use 6 hex digits, like #ff4500',
      opacity: 'Opacity must be a number from 0 to 100',
      pallette: 'Pick the pallette this color belongs to',
    })
    expect(checkColorForm({ ...goodColor, colorType: ['red', 'blue', 'green'] }).colorType).toBe('Pick 1 or 2 color types')
    expect(checkColorForm({ ...goodColor, colorType: ['red', 'red'] }).colorType).toBe('Pick 1 or 2 color types')
    expect(checkColorForm({ ...goodColor, colorType: ['pink'] }).colorType).toBe('Pick 1 or 2 color types')
    expect(checkColorForm({ ...goodColor, opacity: NaN }).opacity).toBe('Opacity must be a number from 0 to 100')
  })

  test("an existing color's form takes the pallette's _id from a populated pallette", () => {
    const color = { _id: 'c1', name: 'Teal', colorType: ['Blue', 'pink'], hexcode: '#40E0D0', opacity: 0, pallette: { _id: 'a1', name: 'Ocean' } }
    expect(colorFormValues(color)).toEqual({ name: 'Teal', colorType: ['blue'], hexcode: '#40E0D0', opacity: 0, pallette: 'a1' })
    expect(colorFormValues(null)).toEqual({ name: '', colorType: [], hexcode: '#ff4500', opacity: 100, pallette: '' })
  })
})

describe('formErrorsFrom', () => {
  const answer = (status: number, data: object) => ({ status, statusText: '', data, timeMs: 1, sizeBytes: 10 })

  test('puts a list field\'s message (like hexcodes.1) on the field, and a 409 on the name', () => {
    expect(formErrorsFrom(answer(400, { errors: { 'hexcodes.1': 'bad', name: 'name is required' } }))).toEqual({
      hexcodes: 'bad',
      name: 'name is required',
    })
    expect(formErrorsFrom(answer(409, { message: 'name "Ocean" is already taken' }))).toEqual({
      name: 'name "Ocean" is already taken',
    })
    expect(formErrorsFrom(answer(500, { message: 'oops' }))).toEqual({})
  })
})
