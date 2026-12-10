import { fetchCatalog } from '../api'
import { useResource } from './useResource'

export function useCatalog() {
  const { data, ...rest } = useResource(fetchCatalog)
  return { catalog: data, ...rest }
}
