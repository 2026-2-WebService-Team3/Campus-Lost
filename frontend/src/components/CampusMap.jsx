import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import {
    MapContainer,
    Marker,
    Popup,
    TileLayer,
    Tooltip,
    useMap
} from 'react-leaflet'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

import {
    CAMPUS_BUILDINGS,
    CAMPUS_CENTER,
    groupItemsByBuilding
} from '../data/campusBuildings'

import { STATUS_LABEL, TYPE_LABEL } from '../api'
import Photo from './Photo'

// 신고 유형에 따른 마커 생성
function markerIcon(items) {

    const lost = items.some(item => item.type === 'LOST')
    const found = items.some(item => item.type === 'FOUND')

    const kind =
        lost && found ? 'mixed'
            : lost ? 'lost'
                : found ? 'found'
                    : 'vacant'

    const size = items.length ? 32 : 12

    return L.divIcon({
        className: 'campus-marker-shell',

        html:
            '<span class="campus-marker ' + kind + '">' +
            (items.length || '') +
            '</span>',

        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        tooltipAnchor: [0, -size / 2],
        popupAnchor: [0, -size / 2],
    })
}

// 전체 캠퍼스 지도 범위
const campusBounds = L.latLngBounds(
    CAMPUS_BUILDINGS.map(building => building.position)
)

const fitOptions = {
    padding: [24, 24],
    maxZoom: 17
}

// 캠퍼스 중심으로 돌아가는 버튼
function ResetView() {

    const map = useMap()

    useEffect(() => {
        map.fitBounds(campusBounds, fitOptions)
    }, [map])

    return (
        <button
            type="button"
            className="secondary campus-reset"
            onClick={() =>
                map.fitBounds(campusBounds, fitOptions)
            }
        >
            캠퍼스 중심
        </button>
    )
}

// 마커 팝업에 표시할 개별 신고 정보
function MapItem({ item }) {

    return (
        <li className="map-item">

            <Link to={'/items/' + item.id}>

                <div className="map-item-photo">
                    <Photo image={item.image} />
                </div>

                <div className="map-item-info">

                    <span className={
                        'badge ' + item.type.toLowerCase()
                    }>
                        {TYPE_LABEL[item.type]}
                    </span>

                    {item.status === 'RETURNED' && (
                        <span className="badge status">
                            {STATUS_LABEL.RETURNED}
                        </span>
                    )}

                    <strong>{item.title}</strong>

                    <span>{item.location}</span>

                    <small>
                        {item.category} · {item.date}
                    </small>

                </div>

            </Link>

        </li>
    )
}

// 메인 지도 컴포넌트
export default function CampusMap({ items }) {

    // 신고 데이터를 건물별로 분류
    const { groups, unmapped } = useMemo(
        () => groupItemsByBuilding(items),
        [items]
    )

    const [tileError, setTileError] = useState(false)

    const mappedCount = items.length - unmapped.length

    return (

        <section
            className="campus-map-panel panel"
            aria-label="한동대학교 분실물 지도"
        >

            {/* 지도 제목 및 신고 개수 */}
            <div className="campus-map-head">

                <div>
                    <h2>한동대학교 캠퍼스 지도</h2>

                    <p className="muted">
                        지도에 표시 {mappedCount}건 ·
                        위치 미인식 {unmapped.length}건
                    </p>
                </div>

                {/* 지도 범례 */}
                <div className="campus-legend">

                    <span><i className="lost" />분실</span>

                    <span><i className="found" />습득</span>

                    <span><i className="mixed" />분실·습득</span>

                    <span><i className="vacant" />신고 없음</span>

                </div>

            </div>

            {/* Leaflet 지도 */}
            <MapContainer
                center={CAMPUS_CENTER}
                zoom={17}
                minZoom={15}
                maxZoom={19}
                scrollWheelZoom={false}
                className="campus-map"
            >

                {/* OpenStreetMap 지도 이미지 */}
                <TileLayer
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution={
                        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    }
                    maxZoom={19}
                    eventHandlers={{
                        tileerror: () => setTileError(true)
                    }}
                />

                <ResetView />

                {/* 건물별 마커 생성 */}
                {groups.map(group => (

                    <Marker
                        key={group.name}
                        position={group.position}
                        icon={markerIcon(group.items)}
                        title={group.name}
                        alt={group.name}
                        zIndexOffset={
                            group.items.length ? 1000 : 0
                        }
                    >

                        {/* 건물명 표시 */}
                        <Tooltip
                            direction="top"
                            permanent={group.items.length > 0}
                        >
                            {group.name}
                        </Tooltip>

                        {/* 마커 클릭 시 상세 정보 */}
                        <Popup
                            maxHeight={320}
                            minWidth={220}
                        >

                            <h3 className="map-popup-title">
                                {group.name} · {group.items.length}건
                            </h3>

                            {group.items.length ? (

                                <ul className="map-items">

                                    {group.items.map(item => (
                                        <MapItem
                                            key={item.id}
                                            item={item}
                                        />
                                    ))}

                                </ul>

                            ) : (

                                <p>
                                    현재 검색 조건에 맞는 신고가 없습니다.
                                </p>

                            )}

                        </Popup>

                    </Marker>

                ))}

            </MapContainer>

            {/* 지도 이미지 로딩 오류 */}
            {tileError && (
                <p className="campus-map-note" role="status">
                    일부 지도 이미지가 로딩되지 않았습니다.
                    인터넷 연결을 확인해 주세요.
                </p>
            )}

            <p className="campus-map-note">
                마커 숫자는 해당 건물의 신고 수입니다.
                클릭하면 실제 입력 장소와 상세 정보를 확인할 수 있습니다.
                지도 위치는 건물 대표 좌표입니다.
            </p>

            {/* 지도에 표시된 신고 */}
            <details
                className="campus-map-results"
                open={mappedCount === 0 ? true : undefined}
            >

                <summary>
                    지도에 표시된 신고 ({mappedCount}건)
                </summary>

                {groups
                    .filter(group => group.items.length)
                    .map(group => (

                        <div
                            key={group.name}
                            className="map-building-group"
                        >

                            <h3>
                                {group.name} · {group.items.length}건
                            </h3>

                            <ul className="map-items">

                                {group.items.map(item => (
                                    <MapItem
                                        key={item.id}
                                        item={item}
                                    />
                                ))}

                            </ul>

                        </div>

                    ))}

                {mappedCount === 0 && (
                    <p className="muted">
                        지도에 표시할 신고가 없습니다.
                    </p>
                )}

            </details>

            {/* 건물명 인식에 실패한 신고 */}
            {unmapped.length > 0 && (

                <details
                    className="campus-map-results"
                    open={mappedCount === 0 ? true : undefined}
                >

                    <summary>
                        위치 미인식 신고 ({unmapped.length}건)
                    </summary>

                    <p className="muted">
                        건물이 등록되지 않았거나 여러 건물이 포함된
                        장소는 지도에 임의로 표시하지 않습니다.
                    </p>

                    <ul className="map-items">

                        {unmapped.map(item => (

                            <MapItem
                                key={item.id}
                                item={item}
                            />

                        ))}

                    </ul>

                </details>

            )}

        </section>

    )
}