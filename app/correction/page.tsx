import type { Metadata } from 'next';
import Link from 'next/link';
import { Crumbs } from '../../components/ui';
import { CORRECTION_CONTACT, OVERRIDES } from '../../lib/data';

export const metadata: Metadata = {
  title: '정정 요청',
  description: '근처 병원 찾기에 실린 의료기관 정보가 틀렸거나 바뀌었을 때 알리는 방법과 처리 기준을 안내합니다.',
  alternates: { canonical: '/correction' },
};

export default function Correction() {
  return (
    <div className="prose">
      <Crumbs items={[{ name: '홈', href: '/' }, { name: '정정 요청', href: '/correction' }]} />
      <h1>정정 요청</h1>
      <p>이름, 주소, 전화번호, 홈페이지, 지도 위치가 실제와 다르거나 폐업·이전한 기관이 보인다면 알려 주세요.</p>

      <h2>알리는 방법</h2>
      <p>
        이메일 <a href={CORRECTION_CONTACT.href}>{CORRECTION_CONTACT.label}</a>로 아래 내용을 보내 주세요.
      </p>
      <ol>
        <li>페이지 주소 (예: clinicnearmap.com/eye/seoul/gangnam-gu)</li>
        <li>기관 이름</li>
        <li>틀린 항목과 바른 내용</li>
        <li>의료기관 관계자라면 기관명과 연락처 (확인용, 공개하지 않습니다)</li>
      </ol>

      <h2>처리 기준</h2>
      <ul>
        <li>접수 후 7일 안에 확인하고 결과를 회신합니다.</li>
        <li>이 사이트의 정리 과정에서 생긴 오류(분류, 지역 구분, 주소 표시, 링크 등)는 바로 고칩니다.</li>
        <li>원본 공공데이터 자체가 다른 경우에는 임의로 바꾸지 않습니다. 해당 의료기관이 관할 보건소와 건강보험심사평가원에 변경 사항을 신고하면, 매월 1일 갱신 때 자동으로 반영됩니다.</li>
        <li>표시 순서 변경, 추천 문구 추가, 다른 기관과의 비교 요청은 받지 않습니다. 모든 기관은 같은 규칙으로 표시됩니다 (<Link href="/policy">운영 원칙</Link>).</li>
      </ul>

      <h2>반영 기록</h2>
      {OVERRIDES.length === 0 ? (
        <p className="muted">아직 접수된 정정 요청이 없습니다. 반영한 내용은 날짜와 함께 이곳에 기록합니다.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>반영일</th><th>기관</th><th>내용</th></tr></thead>
            <tbody>
              {[...OVERRIDES].sort((a, b) => b.date.localeCompare(a.date)).map((o) => (
                <tr key={o.id + o.field}><td>{o.date}</td><td>{o.name}</td><td>{o.note}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
