import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'

const usePagePagination = (pageSize: number) => {
  const [params, setParams] = useSearchParams()
  const value = Number(params.get('page'))
  const page = Number.isSafeInteger(value) && value > 0 ? value : 1
  return {
    page,
    offset: (page - 1) * pageSize,
    changePage: (nextPage: number) => {
      const next = new URLSearchParams(params)
      if (nextPage === 1) next.delete('page')
      else next.set('page', String(nextPage))
      setParams(next)
    }
  }
}

export default usePagePagination

// Страница за пределами totalCount исправляется на последнюю доступную,
// чтобы прямой URL не показывал пустую страницу.
export const usePageWithinTotal = (
  pageSize: number,
  page: number,
  changePage: (nextPage: number) => void,
  totalCount?: number
) => {
  useEffect(() => {
    if (!totalCount) return
    const lastPage = Math.max(1, Math.ceil(totalCount / pageSize))
    if (page > lastPage) changePage(lastPage)
  }, [pageSize, page, changePage, totalCount])
}
