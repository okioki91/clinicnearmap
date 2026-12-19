import { PriceItem, PriceSido, priceItemMetadata, priceItemParams, priceSidoMetadata } from '../../../../components/dept/Price';
import { priceSido } from '../../../../lib/nonpay';

// 항목(/eye/price/lasik)과 시도(/eye/price/daejeon)가 같은 자리를 쓴다. 시도 주소는 항목 주소와 겹치지 않을 때만 만든다.
export const dynamicParams = false;
export const generateStaticParams = () => priceItemParams('eye');
type Props = { params: Promise<{ item: string }> };
export async function generateMetadata({ params }: Props) {
  const { item } = await params;
  return priceSido('eye', item) ? priceSidoMetadata('eye', item) : priceItemMetadata('eye', item);
}
export default async function Page({ params }: Props) {
  const { item } = await params;
  return priceSido('eye', item) ? <PriceSido k="eye" slug={item} /> : <PriceItem k="eye" item={item} />;
}
