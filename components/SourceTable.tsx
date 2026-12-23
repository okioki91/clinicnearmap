import Link from 'next/link';
import { OVERRIDES } from '../lib/data';

/** 항목별 출처. 운영 원칙과 데이터 안내가 함께 쓴다. 새 자료를 붙이면 여기에도 한 줄 넣는다. */
const ROWS: { item: string; source: string; url?: string; note: string }[] = [
  { item: '의료기관 목록, 주소, 전화, 좌표, 개설일', source: '건강보험심사평가원 병원정보서비스', url: 'https://www.data.go.kr/data/15001698/openapi.do', note: '모든 페이지의 기본 자료' },
  { item: '진료시간, 휴진일', source: '건강보험심사평가원 의료기관별상세정보서비스', note: '' },
  { item: '진료시간 보완 (표시: 중)', source: '국립중앙의료원 전국 병·의원 찾기 서비스', url: 'https://www.data.go.kr/data/15000736/openapi.do', note: '심평원에 진료시간이 없는 기관만 채움' },
  { item: '진료시간 보완 (표시: 업)', source: '운영자 직접 확인', note: '기관 누리집이나 전화로 확인한 값. 심평원에 등록되면 심평원 값을 씀' },
  { item: '다빈도 질병 5개', source: '건강보험심사평가원 병원진료정보조회서비스', note: '안과·정형외과 의원' },
  { item: '평가 등급', source: '건강보험심사평가원 병원평가정보서비스', note: '심평원 등급을 그대로 옮김' },
  { item: '비급여 금액', source: '건강보험심사평가원 비급여진료비정보조회서비스', url: 'https://www.data.go.kr/data/15001700/openapi.do', note: '병원급만 공개되어 의원급 금액은 없음' },
  { item: '근처 약국', source: '국립중앙의료원 전국 약국 정보', note: '' },
  { item: '지하철역 위치', source: '국가철도공단 전국도시철도역사정보', note: '' },
  { item: '역까지 거리, 근처 기관 수', source: '이 사이트 계산', note: '두 좌표 사이 직선거리. 걷는 거리와 다름' },
  { item: '홈페이지 주소, 동 이름 보완', source: '운영자 확인', note: '공공데이터에 비어 있거나 틀린 값을 확인 후 고침' },
];

export default function SourceTable() {
  return (
    <div className="table-wrap">
      <table>
        <caption>항목별 출처</caption>
        <thead><tr><th scope="col">항목</th><th scope="col">출처</th><th scope="col">비고</th></tr></thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.item}>
              <td>{r.item}</td>
              <td>{r.url ? <a href={r.url} rel="noopener" target="_blank">{r.source}</a> : r.source}</td>
              <td>
                {r.note}
                {r.item.startsWith('홈페이지') && <> (<Link href="/correction">반영 기록 {OVERRIDES.length}건</Link>)</>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
