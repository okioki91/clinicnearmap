import { PriceItem, priceItemMetadata, priceItemParams } from '../../../../components/dept/Price';

export const dynamicParams = false;
export const generateStaticParams = () => priceItemParams('plastic');
type Props = { params: Promise<{ item: string }> };
export async function generateMetadata({ params }: Props) { return priceItemMetadata('plastic', (await params).item); }
export default async function Page({ params }: Props) { return <PriceItem k="plastic" item={(await params).item} />; }
