import { PriceItem, priceItemMetadata, priceItemParams } from '../../../../components/dept/Price';

export const dynamicParams = false;
export const generateStaticParams = () => priceItemParams('dental');
type Props = { params: Promise<{ item: string }> };
export async function generateMetadata({ params }: Props) { return priceItemMetadata('dental', (await params).item); }
export default async function Page({ params }: Props) { return <PriceItem k="dental" item={(await params).item} />; }
