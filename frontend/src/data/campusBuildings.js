// 한동대학교 캠퍼스 중심 좌표
export const CAMPUS_CENTER = [36.10326, 129.38885]

//건물 장소 좌표 특정
const building = (name, lat, lng, osmId, aliases = []) => ({
    name,
    position: [lat, lng],
    osmId,
    aliases: [name, ...aliases],
})

// 한동대학교 건물 및 시설 좌표
// 출처: OpenStreetMap contributors
// https://www.openstreetmap.org/copyright
export const CAMPUS_BUILDINGS = [
    building('오석관', 36.102852, 129.386940, 396143705,
        ['오석', '도서관', '학술정보관', 'Oseok Hall']),

    building('뉴턴홀', 36.103481, 129.386425, 396143703,
        ['뉴턴', 'Newton Hall']),

    building('올네이션스홀', 36.102844, 129.386125, 396143704,
        ['올네이션스', 'All Nations Hall']),

    building('느헤미야홀', 36.103924, 129.387219, 396143702,
        ['느헤미야', 'Nehemiah Hall']),

    building('현동홀', 36.103842, 129.388686, 396143701,
        ['현동', 'Hyundong Hall']),

    building('학생회관', 36.102281, 129.389248, 396143697,
        ['학관', '학생식당', 'Student Union Hall']),

    building('복지동', 36.102102, 129.390223, 396143696,
        ['복지관', 'Welfare Center']),

    building('언어교육원', 36.104697, 129.389503, 396143720,
        ['GLC', 'Global Language Center']),

    building('효암채플', 36.104442, 129.390567, 396143721,
        ['효암', 'Hyoam Chapel']),

    building('효암채플 별관', 36.104553, 129.390126, 396143722,
        ['효암별관', '채플별관']),

    building('산학협력관', 36.103288, 129.391379, 396143687,
        ['산학협력']),

    building('창업보육센터', 36.103509, 129.385675, 396143707),

    building('에벤에셀관', 36.103168, 129.391857, 396143688,
        ['에벤에셀', 'Ebenezer Hall']),

    building('비전관', 36.102817, 129.391587, 396143689),

    building('창조관', 36.102554, 129.391459, 396143690,
        ['Creation Hall']),

    building('벧엘관', 36.102255, 129.391323, 396143691,
        ['Bethel Hall']),

    building('로뎀관', 36.101938, 129.391240, 396143692,
        ['로뎀', 'Lothem Hall']),

    building('아이하우스', 36.101733, 129.390820, 396143693,
        ['I-House', 'I House']),

    building('국제관', 36.101555, 129.391346, 396143694),

    building('은혜관', 36.101501, 129.390749, 396143695,
        ['Grace Hall']),

    building('하용조관', 36.101739, 129.390117, 475648942,
        ['하용조', 'Ha Yong Jo Hall']),

    building('니고데모하우스', 36.101480, 129.389903, 396143729),

    building('생태공원', 36.103021, 129.386702, 722643245,
        ['Eco Garden']),

    building('히딩크 드림필드', 36.102294, 129.387592, 396143742,
        ['히딩크', '드림필드']),

    building('나눔평봉필드', 36.103358, 129.389693, 396143723,
        ['나눔평봉']),
]


// 띄어쓰기, 대소문자, 특수문자 차이 제거
const normalize = (value) => String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')


export function matchBuilding(location) {

    const normalized = normalize(location)
    const matches = []

    for (const b of CAMPUS_BUILDINGS) {

        for (const alias of b.aliases.map(normalize)) {

            if (!alias) continue

            for (
                let start = normalized.indexOf(alias);
                start !== -1;
                start = normalized.indexOf(alias, start + 1)
            ) {

                matches.push({
                    building: b,
                    start,
                    end: start + alias.length,
                })
            }
        }
    }

    // 더 긴 건물명과 겹치는 짧은 이름 제외

    const candidates = matches.filter(match =>
        !matches.some(other =>
            other.building !== match.building &&
            other.start <= match.start &&
            other.end >= match.end &&
            other.end - other.start > match.end - match.start
        )
    )

    const unique = [
        ...new Set(candidates.map(match => match.building))
    ]

    // 하나의 건물로 식별되는 경우만 반환
    return unique.length === 1 ? unique[0] : null
}


export function groupItemsByBuilding(items) {

    const groups = new Map(
        CAMPUS_BUILDINGS.map(b => [b.name, []])
    )

    const unmapped = []

    for (const item of items) {

        const matched = matchBuilding(item.location)

        if (matched) {
            groups.get(matched.name).push(item)
        } else {
            unmapped.push(item)
        }
    }

    return {
        groups: CAMPUS_BUILDINGS.map(b => ({
            ...b,
            items: groups.get(b.name),
        })),
        unmapped,
    }
}