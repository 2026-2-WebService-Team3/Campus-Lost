
// Backend API 주소 설정
const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'
).replace(/\/$/, '')

const ITEMS_URL = '/api/items'

// 카테고리 변환
const CATEGORY_MAP = {
  '전자기기': 'ELECTRONICS',
  '지갑/카드': 'WALLET_CARD',
  '가방': 'BAG',
  '의류': 'CLOTHING',
  '도서/문구': 'BOOK_STATIONERY',
  '기타': 'ETC',
}

const REVERSE_CATEGORY_MAP = Object.fromEntries(
    Object.entries(CATEGORY_MAP).map(([key, value]) => [value, key])
)

export const CATEGORIES = Object.keys(CATEGORY_MAP)

export const TYPE_LABEL = {
  LOST: '분실',
  FOUND: '습득',
}

// 공통 HTTP 요청 처리
async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, options)

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))

    throw new Error(
        error.message || `API 요청 실패 (${response.status})`
    )
  }

  if (response.status === 204) return null

  return response.json()
}

// Backend 데이터를 Frontend 형식으로 변환
function normalizeItem(item) {
  const attachment = item.attachments?.[0]

  return {
    ...item,
    category: REVERSE_CATEGORY_MAP[item.category] || item.category,
    date: item.createdAt?.slice(0, 10) || '',
    image: attachment
        ? {
          id: attachment.id,
          name: attachment.originalFilename,
          url: `${API_BASE_URL}/api/attachments/${attachment.id}/view`,
          downloadUrl: `${API_BASE_URL}/api/attachments/${attachment.id}/download`,
        }
        : null,
  }
}

// Frontend 데이터를 Backend Request DTO로 변환
function toRequest(data) {
  return {
    title: data.title,
    description: data.description,
    type: data.type,
    category: CATEGORY_MAP[data.category] || data.category,
    location: data.location,
    contact: data.contact,
  }
}

// GET: 전체 신고 조회
export async function getItems({
                                 type,
                                 category,
                                 location,
                                 from,
                                 to,
                                 keyword,
                                 page = 0,
                                 size = 6,
                                 sort = 'newest',
                               } = {}) {
  const params = new URLSearchParams()

  if (category) {
    params.set('category', CATEGORY_MAP[category] || category)
  }

  const query = params.toString()

  const data = await request(
      `${ITEMS_URL}${query ? `?${query}` : ''}`
  )

  let items = data.map(normalizeItem)

  // 임시 Frontend 복합검색
  if (type) {
    items = items.filter(i => i.type === type)
  }

  if (location) {
    items = items.filter(i => i.location.includes(location))
  }

  if (from) {
    items = items.filter(i => i.date >= from)
  }

  if (to) {
    items = items.filter(i => i.date <= to)
  }

  if (keyword) {
    items = items.filter(i =>
        i.title.includes(keyword) ||
        i.description.includes(keyword)
    )
  }

  // 정렬
  items.sort((a, b) =>
      sort === 'oldest' ? a.id - b.id : b.id - a.id
  )

  // 임시 Frontend 페이지네이션
  return {
    content: items.slice(page * size, page * size + size),
    page,
    totalPages: Math.max(1, Math.ceil(items.length / size)),
    totalElements: items.length,
  }
}

// GET: 상세 조회
export async function getItem(id) {
  const data = await request(`${ITEMS_URL}/${id}`)
  return normalizeItem(data)
}

// POST: 신고 등록
export async function createItem(data) {
  const saved = await request(ITEMS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(toRequest(data)),
  })

  return saveImage(saved, data.image)
}

// PUT: 신고 수정
export async function updateItem(id, data) {
  const saved = await request(`${ITEMS_URL}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(toRequest(data)),
  })

  return saveImage(saved, data.image)
}

// DELETE: 신고 삭제
export async function deleteItem(id) {
  await request(`${ITEMS_URL}/${id}`, {
    method: 'DELETE',
  })
}

// PATCH: 반환 처리
export async function returnItem(id) {
  const data = await request(`${ITEMS_URL}/${id}/return`, {
    method: 'PATCH',
  })

  return normalizeItem(data)
}

// POST: 사진 업로드
export async function uploadImage(id, file) {
  const formData = new FormData()
  formData.append('files', file)

  return request(`${ITEMS_URL}/${id}/attachments`, {
    method: 'POST',
    body: formData,
  })
}

// 신고 저장 후 사진 업로드
async function saveImage(saved, image) {
  if (!image?.file) return normalizeItem(saved)

  try {
    await uploadImage(saved.id, image.file)
  } catch (error) {
    const uploadError = new Error(
        `신고는 저장됐지만 사진 업로드에 실패했습니다: ${error.message}`
    )
    uploadError.savedId = saved.id
    throw uploadError
  }

  return getItem(saved.id)
}

// 사진 미리보기
export const MAX_IMAGE_SIZE = 1024 * 1024

export function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!['image/jpeg', 'image/png', 'image/gif'].includes(file.type)) {
      return reject(new Error('JPG, PNG, GIF 파일만 가능합니다.'))
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return reject(new Error('사진은 1MB 이하만 올릴 수 있습니다.'))
    }

    const reader = new FileReader()

    reader.onload = () => resolve({
      name: file.name,
      url: reader.result,
      file: file,
    })

    reader.onerror = () =>
        reject(new Error('사진을 읽지 못했습니다.'))

    reader.readAsDataURL(file)
  })
}
