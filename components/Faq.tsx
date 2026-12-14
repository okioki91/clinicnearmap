import type { QA } from '../lib/faq';
import { JsonLd } from './ui';

/** 자주 묻는 질문: 화면의 문답과 FAQPage 구조화 데이터가 같은 값을 쓴다 */
export default function Faq({ qa, note }: { qa: QA[]; note?: string }) {
  if (!qa.length) return null;
  return (
    <section>
      <h2>자주 묻는 질문</h2>
      <dl className="faq">
        {qa.map((x) => <div key={x.q}><dt>{x.q}</dt><dd>{x.a}</dd></div>)}
      </dl>
      <p className="muted">{note ?? '답은 공공데이터에 등록된 값을 센 것으로, 페이지를 새로 만들 때마다 다시 계산합니다. 특정 기관을 추천하는 내용이 아닙니다.'}</p>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) }} />
    </section>
  );
}
