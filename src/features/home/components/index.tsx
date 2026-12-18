import { Link } from 'react-router-dom';
import {
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { StorefrontLayout } from '../../../shared/layouts/StorefrontLayout';
import { HomePromoBannerCarousel } from '../../banner';
import {
  ProductCard,
  useCatalogProducts,
  useCategoryTree,
} from '../../catalog';

/**
 * Monochrome Atelier Lookbook Home Page implementing US-06 (public catalog showcase).
 */
const Home = () => {
  const {
    data: categories = [],
    isError: categoryError,
    refetch: reloadCategories,
  } = useCategoryTree();
  const {
    data: productPage,
    isLoading,
    isError,
    refetch,
  } = useCatalogProducts(undefined, {
    page: 0,
    size: 8,
    sort: 'createdAt,desc',
  });

  const featuredProducts = productPage?.items ?? [];

  return (
    <StorefrontLayout>
      <HomePromoBannerCarousel />

      {/* 1. Editorial Hero Lookbook */}
      <section className="border-b border-[#eaeaea] bg-white">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-16">
          <div className="space-y-6 lg:col-span-6">
            <span className="inline-block rounded-md border border-[#eaeaea] bg-[#fafafa] px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
              ATELIER MAISON • THU / ĐÔNG 2026
            </span>

            <h1 className="text-4xl font-normal tracking-[-0.03em] text-black sm:text-5xl lg:text-[56px] lg:leading-[64px]">
              Nghệ Thuật May Đo Tối Giản Đương Đại
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[#4c4546] sm:text-base">
              Khám phá bộ sưu tập trang phục thiết kế với chất liệu tự nhiên
              tuyển chọn, phom dáng kiến trúc sắc sảo và trạng thái tồn kho cập
              nhật theo thời gian thực.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/products"
                className="inline-flex h-12 items-center gap-2 rounded-md bg-black px-6 text-xs font-medium tracking-[0.04em] text-white uppercase transition hover:bg-[#1f1f1f]"
              >
                <span>Khám phá bộ sưu tập</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/products/ao-polo-the-thao-nam-phoi-vien"
                className="inline-flex h-12 items-center gap-2 rounded-md border border-[#eaeaea] bg-white px-6 text-xs font-medium tracking-[0.04em] text-[#333333] uppercase transition hover:border-black hover:text-black"
              >
                <span>Xem thiết kế nổi bật</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[4/5] max-h-[560px] w-full overflow-hidden border border-[#eaeaea] bg-[#f3f3f3]">
              <img
                src="/images/atelier-hero.png"
                alt="Atelier Maison Editorial Collection"
                className="h-full w-full object-cover object-top"
              />
              <div className="absolute right-4 bottom-4 rounded bg-white/95 px-3.5 py-2 text-[11px] font-medium tracking-wider text-black uppercase backdrop-blur-xs">
                Atelier Archive • Saigon &amp; Milan
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Categories Navigation Strip */}
      {(categories.length > 0 || categoryError) && (
        <section className="mx-auto max-w-[1440px] px-4 pt-12 sm:px-6 lg:px-10">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
                DANH MỤC CHỌN LỌC
              </p>
              <h2 className="mt-1 text-2xl font-medium tracking-tight text-black">
                Mua sắm theo dòng sản phẩm
              </h2>
            </div>
            <Link
              to="/products"
              className="text-xs font-semibold tracking-wider text-black uppercase underline underline-offset-4"
            >
              Tất cả danh mục →
            </Link>
          </div>

          {categoryError && (
            <p role="alert" className="mb-4 text-sm">
              Chưa tải được danh mục.{' '}
              <button
                type="button"
                onClick={() => reloadCategories()}
                className="underline underline-offset-4"
              >
                Thử lại
              </button>
            </p>
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categories.slice(0, 8).map((cat) => (
              <div
                key={cat.id}
                className="rounded-md border border-[#eaeaea] bg-white p-5"
              >
                <Link
                  to={`/categories/${encodeURIComponent(cat.slug)}`}
                  className="group flex items-center justify-between gap-2 hover:underline"
                >
                  <span className="text-xs font-semibold tracking-wider text-black uppercase">
                    {cat.name}
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[#71717a] transition group-hover:translate-x-1"
                  />
                </Link>
                {cat.children.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                    {cat.children.map((child) => (
                      <li key={child.id}>
                        <Link
                          className="inline-block py-1 text-xs text-neutral-600 underline-offset-4 hover:underline"
                          to={`/categories/${encodeURIComponent(child.slug)}`}
                        >
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Featured Active Products Grid */}
      <section className="mx-auto max-w-[1440px] px-4 pt-14 sm:px-6 lg:px-10">
        <div className="mb-6 flex items-end justify-between border-b border-[#eaeaea] pb-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
              NEW ARRIVALS &amp; ESSENTIALS
            </p>
            <h2 className="mt-1 text-2xl font-medium tracking-tight text-black">
              Sản Phẩm Mới Nhất
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-black uppercase hover:underline"
          >
            <span>Xem toàn bộ cửa hàng</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="animate-pulse border border-[#eaeaea] bg-white p-3"
              >
                <div className="aspect-3/4 bg-[#eeeeee]" />
                <div className="mt-3 h-4 w-3/4 bg-[#eeeeee]" />
                <div className="mt-2 h-4 w-1/3 bg-[#eeeeee]" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-md border border-rose-200 bg-rose-50 p-8 text-center">
            <p className="text-sm text-rose-800">
              Không thể kết nối máy chủ để tải danh sách sản phẩm.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-md border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="rounded-md border border-dashed border-[#cfc4c5] bg-white p-10 text-center text-xs text-[#71717a]">
            Chưa có sản phẩm đang bán trong hệ thống.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Maison Value Propositions */}
      <section className="mx-auto max-w-[1440px] px-4 pt-16 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-md border border-[#eaeaea] bg-white p-6">
            <Sparkles className="h-5 w-5 text-black" />
            <h3 className="mt-3 text-sm font-semibold text-black">
              Chất Liệu Tuyển Chọn
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#71717a]">
              Vải dệt cao cấp thoáng khí, giữ phom dáng chuẩn xác sau nhiều lần
              sử dụng.
            </p>
          </div>
          <div className="rounded-md border border-[#eaeaea] bg-white p-6">
            <Truck className="h-5 w-5 text-black" />
            <h3 className="mt-3 text-sm font-semibold text-black">
              Giao Hàng Nhanh Toàn Quốc
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#71717a]">
              Đóng gói tiêu chuẩn bảo quản nếp áo, cập nhật hành trình vận đơn
              minh bạch.
            </p>
          </div>
          <div className="rounded-md border border-[#eaeaea] bg-white p-6">
            <ShieldCheck className="h-5 w-5 text-black" />
            <h3 className="mt-3 text-sm font-semibold text-black">
              Hỗ Trợ Đổi Trả 14 Ngày
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#71717a]">
              Gửi yêu cầu đổi size hoặc hoàn tiền trực tuyến nhanh chóng kèm
              theo dõi minh bạch.
            </p>
          </div>
        </div>
      </section>
    </StorefrontLayout>
  );
};

export default Home;
