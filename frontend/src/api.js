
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
    Object.entries(CATEGORY_MAP).map(
        ([key, value]) => [value, key]
    )
)

export const CATEGORIES = Object.keys(CATEGORY_MAP)

export const TYPE_LABEL = {
  LOST: '분실',
  FOUND: '습득',
}

// 공통 HTTP 요청 처리
async function request(path, options = {}) {

  const response = await fetch(
      `${API_BASE_URL}${path}`,
      options
  )

  if (!response.ok) {

    const error = await response.json().catch(() => ({}))

    throw new Error(
        error.message ||
        `API 요청 실패 (${response.status})`
    )
  }

  // DELETE 응답은 Body가 없음
  if (response.status === 204) return null

  return response.json()
}

// Backend → Frontend 데이터 변환
function normalizeItem(item) {

  const attachment = item.attachments?.[0]

  return {
    ...item,

    category:
        REVERSE_CATEGORY_MAP[item.category] || item.category,

    date: item.createdAt?.slice(0, 10) || '',

    image: attachment
        ? {
          id: attachment.id,

          name: attachment.originalFilename,

          url:
              `${API_BASE_URL}/api/attachments/${attachment.id}/view`,

          downloadUrl:
              `${API_BASE_URL}/api/attachments/${attachment.id}/download`,
        }
        : null,
  }
}

// Frontend → Backend Request DTO 변환
function toRequest(data) {

  return {
    title: data.title,
    description: data.description,
    type: data.type,

    category:
        CATEGORY_MAP[data.category] || data.category,

    location: data.location,
    contact: data.contact,
  }
}

// GET: 신고 목록 조회
// Backend 페이지네이션 및 정렬 적용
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

  // 카테고리 조건 전달
  if (category) {

    params.set(
        'category',
        CATEGORY_MAP[category] || category
    )
  }

  // 복합검색 조건 확인
  const hasAdvancedSearch =
      type || location || from || to || keyword

  // 일반 목록 및 카테고리 조회
  // Backend Pagination 적용
  if (!hasAdvancedSearch) {

    params.set('page', String(page))

    params.set('size', String(size))

    params.set(
        'sort',
        sort === 'oldest'
            ? 'createdAt,asc'
            : 'createdAt,desc'
    )

    const data = await request(
        `${ITEMS_URL}/page?${params.toString()}`
    )

    return {
      ...data,

      content: data.content.map(normalizeItem),
    }
  }

  // 복합검색은 다음 Commit에서 Backend로 이전
  // 현재는 기존 Frontend 검색 기능을 유지
  const query = params.toString()

  const data = await request(
      `${ITEMS_URL}${query ? `?${query}` : ''}`
  )

  let items = data.map(normalizeItem)

  // 유형 검색
  if (type) {

    items = items.filter(
        i => i.type === type
    )
  }

  // 장소 검색
  if (location) {

    items = items.filter(
        i => i.location.includes(location)
    )
  }

  // 시작 날짜 검색
  if (from) {

    items = items.filter(
        i => i.date >= from
    )
  }

  // 종료 날짜 검색
  if (to) {

    items = items.filter(
        i => i.date <= to
    )
  }

  // 키워드 검색
  if (keyword) {

    items = items.filter(
        i =>
            i.title.includes(keyword) ||
            i.description.includes(keyword)
    )
  }

  // 임시 Frontend 정렬
  items.sort((a, b) => {

    const order =
        String(a.createdAt).localeCompare(
            String(b.createdAt)
        ) || a.id - b.id

    return sort === 'oldest' ? order : -order
  })

  // 복합검색에 대한 임시 Frontend Pagination
  return {

    content: items.slice(
        page * size,
        page * size + size
    ),

    page,

    size,

    totalPages: Math.max(
        1,
        Math.ceil(items.length / size)
    ),

    totalElements: items.length,
  }
}

// GET: 신고 상세 조회
export async function getItem(id) {

  const data = await request(
      `${ITEMS_URL}/${id}`
  )

  return normalizeItem(data)
}

// POST: 신고 등록
export async function createItem(data) {

  const saved = await request(ITEMS_URL, {

    method: 'POST',

    headers: {
      'Content-Type': 'application/json',
    },

    body: JSON.stringify(
        toRequest(data)
    ),
  })

  return saveImage(saved, data.image)
}

// PUT: 신고 수정
export async function updateItem(id, data) {

  const saved = await request(
      `${ITEMS_URL}/${id}`, {

        method: 'PUT',

        headers: {
          'Content-Type': 'application/json',
        },

        body: JSON.stringify(
            toRequest(data)
        ),
      }
  )

  return saveImage(saved, data.image)
}

// DELETE: 신고 삭제
export async function deleteItem(id) {

  await request(
      `${ITEMS_URL}/${id}`, {

        method: 'DELETE',
      }
  )
}

// PATCH: 반환 처리
export async function returnItem(id) {

  const data = await request(
      `${ITEMS_URL}/${id}/return`, {

        method: 'PATCH',
      }
  )

  return normalizeItem(data)
}

// POST: 사진 업로드
export async function uploadImage(id, file) {

  const formData = new FormData()

  formData.append('files', file)

  return request(
      `${ITEMS_URL}/${id}/attachments`, {

        method: 'POST',

        body: formData,
      }
  )
}

// 신고 저장 후 사진 업로드
async function saveImage(saved, image) {

  if (!image?.file) {

    return normalizeItem(saved)
  }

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

// 사진 용량 제한
export const MAX_IMAGE_SIZE = 1024 * 1024

// 사진 미리보기
export function readImage(file) {

  return new Promise((resolve, reject) => {

    if (
        !['image/jpeg', 'image/png', 'image/gif']
            .includes(file.type)
    ) {

      return reject(
          new Error('JPG, PNG, GIF 파일만 가능합니다.')
      )
    }

    if (file.size > MAX_IMAGE_SIZE) {

      return reject(
          new Error('사진은 1MB 이하만 올릴 수 있습니다.')
      )
    }

    const reader = new FileReader()

    reader.onload = () => resolve({

      name: file.name,

      url: reader.result,

      file: file,
    })

    reader.onerror = () => reject(
        new Error('사진을 읽지 못했습니다.')
    )

    reader.readAsDataURL(file)
  })
}
