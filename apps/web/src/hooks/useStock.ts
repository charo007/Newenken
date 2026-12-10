import { fetchStock } from '../api'
import { useResource } from './useResource'

export function useStock() {
  const { data, ...rest } = useResource(fetchStock)
  return { stock: data, ...rest }
}
