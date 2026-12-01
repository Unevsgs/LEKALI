import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PreferencesProvider } from '@/lib/preferences';
import { Toaster } from '@/components/ui/sonner';
import { AppLayout } from '@/components/layout/AppLayout';
import { HomePage } from '@/features/home/HomePage';
import { NotFoundPage } from '@/features/misc/NotFoundPage';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { RedirectIfAuthed, RequireAuth } from '@/features/auth/guards';
import { CatalogProvider } from '@/features/catalog/CatalogProvider';
import { CartProvider } from '@/features/cart/CartProvider';
import { WishlistProvider } from '@/features/wishlist/WishlistProvider';
import { FINANCE_ROLES, MODERATION_ROLES, STAFF_ROLES } from '@/features/auth/types';

const named = <T extends string>(loader: () => Promise<Record<T, React.ComponentType>>, name: T) =>
  lazy(() => loader().then((m) => ({ default: m[name] })));

const CategoriesPage = named(() => import('@/features/catalog/CategoriesPage'), 'CategoriesPage');
const CategoryPage = named(() => import('@/features/catalog/CategoryPage'), 'CategoryPage');
const SearchPage = named(() => import('@/features/catalog/SearchPage'), 'SearchPage');
const ProductPage = named(() => import('@/features/catalog/ProductPage'), 'ProductPage');
const CartPage = named(() => import('@/features/cart/CartPage'), 'CartPage');
const CheckoutPage = named(() => import('@/features/cart/CheckoutPage'), 'CheckoutPage');
const AuthPage = lazy(() => import('@/features/auth/AuthPage').then((m) => ({ default: m.AuthPage })));
const AccountLayout = named(() => import('@/features/account/AccountLayout'), 'AccountLayout');
const ProfilePage = named(() => import('@/features/account/ProfileForm'), 'ProfilePage');
const AddressBook = named(() => import('@/features/account/AddressBook'), 'AddressBook');
const OrdersPage = named(() => import('@/features/account/OrdersPage'), 'OrdersPage');
const WishlistPage = named(() => import('@/features/account/WishlistPage'), 'WishlistPage');
const EnquiriesPage = named(() => import('@/features/account/EnquiriesPage'), 'EnquiriesPage');
const SellPage = named(() => import('@/features/seller/SellPage'), 'SellPage');
const SellerCenter = named(() => import('@/features/seller/SellerCenter'), 'SellerCenter');
const AdminLayout = named(() => import('@/features/admin/AdminLayout'), 'AdminLayout');
const AdminOverview = named(() => import('@/features/admin/AdminOverview'), 'AdminOverview');
const SellerReview = named(() => import('@/features/admin/SellerReview'), 'SellerReview');
const AdminOrders = named(() => import('@/features/admin/AdminOrders'), 'AdminOrders');
const AdminListings = named(() => import('@/features/admin/AdminListings'), 'AdminListings');
const AdminDisputes = named(() => import('@/features/admin/AdminDisputes'), 'AdminDisputes');
const AdminPayouts = named(() => import('@/features/admin/AdminPayouts'), 'AdminPayouts');
const AdminUsers = named(() => import('@/features/admin/AdminUsers'), 'AdminUsers');
const AdminStores = named(() => import('@/features/admin/AdminStores'), 'AdminStores');
const AdminCommission = named(() => import('@/features/admin/AdminCommission'), 'AdminCommission');
const AdminAudit = named(() => import('@/features/admin/AdminAudit'), 'AdminAudit');
const OrderDetailPage = named(() => import('@/features/orders/OrderDetailPage'), 'OrderDetailPage');
const StorePage = named(() => import('@/features/store/StorePage'), 'StorePage');
const ProtectPage = named(() => import('@/features/misc/InfoPages'), 'ProtectPage');
const HelpPage = named(() => import('@/features/misc/InfoPages'), 'HelpPage');
const AboutPage = named(() => import('@/features/misc/InfoPages'), 'AboutPage');

function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <CatalogProvider>
        <CartProvider>
          <WishlistProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<AppLayout />}>
                  <Route index element={<HomePage />} />
                  <Route path="categories" element={<CategoriesPage />} />
                  <Route path="c/:slug" element={<CategoryPage />} />
                  <Route path="search" element={<SearchPage />} />
                  <Route path="p/:id" element={<ProductPage />} />
                  <Route path="cart" element={<CartPage />} />
                  <Route path="checkout" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
                  <Route path="login" element={<RedirectIfAuthed><AuthPage mode="signin" /></RedirectIfAuthed>} />
                  <Route path="signup" element={<RedirectIfAuthed><AuthPage mode="signup" /></RedirectIfAuthed>} />
                  <Route path="account" element={<RequireAuth><AccountLayout /></RequireAuth>}>
                    <Route index element={<ProfilePage />} />
                    <Route path="orders" element={<OrdersPage />} />
                    <Route path="wishlist" element={<WishlistPage />} />
                    <Route path="enquiries" element={<EnquiriesPage />} />
                    <Route path="addresses" element={<AddressBook />} />
                  </Route>
                  <Route path="orders/:id" element={<RequireAuth><OrderDetailPage /></RequireAuth>} />
                  <Route path="store/:slug" element={<StorePage />} />
                  <Route path="sell" element={<SellPage />} />
                  <Route path="seller" element={<RequireAuth><SellerCenter /></RequireAuth>} />
                  <Route path="admin" element={<RequireAuth roles={STAFF_ROLES}><AdminLayout /></RequireAuth>}>
                    <Route index element={<AdminOverview />} />
                    <Route path="sellers" element={<RequireAuth roles={MODERATION_ROLES}><SellerReview /></RequireAuth>} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="listings" element={<RequireAuth roles={MODERATION_ROLES}><AdminListings /></RequireAuth>} />
                    <Route path="disputes" element={<AdminDisputes />} />
                    <Route path="payouts" element={<RequireAuth roles={FINANCE_ROLES}><AdminPayouts /></RequireAuth>} />
                    <Route path="users" element={<AdminUsers />} />
                    <Route path="stores" element={<RequireAuth roles={MODERATION_ROLES}><AdminStores /></RequireAuth>} />
                    <Route path="commission" element={<AdminCommission />} />
                    <Route path="audit" element={<AdminAudit />} />
                  </Route>
                  <Route path="protect" element={<ProtectPage />} />
                  <Route path="help" element={<HelpPage />} />
                  <Route path="about" element={<AboutPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
              <Toaster />
            </BrowserRouter>
          </WishlistProvider>
        </CartProvider>
        </CatalogProvider>
      </AuthProvider>
    </PreferencesProvider>
  );
}

export default App;
