import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, Store } from 'lucide-react';
import { PreferencesProvider } from '@/lib/preferences';
import { AppLayout } from '@/components/layout/AppLayout';
import { HomePage } from '@/features/home/HomePage';
import { CategoriesPage } from '@/features/catalog/CategoriesPage';
import { CategoryPage } from '@/features/catalog/CategoryPage';
import { SearchPage } from '@/features/catalog/SearchPage';
import { ComingSoonPage } from '@/features/misc/ComingSoonPage';
import { NotFoundPage } from '@/features/misc/NotFoundPage';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { AuthPage } from '@/features/auth/AuthPage';
import { RedirectIfAuthed, RequireAuth } from '@/features/auth/guards';
import { AccountLayout } from '@/features/account/AccountLayout';
import { ProfilePage } from '@/features/account/ProfileForm';
import { AddressBook } from '@/features/account/AddressBook';

function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<HomePage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="c/:slug" element={<CategoryPage />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="login" element={<RedirectIfAuthed><AuthPage mode="signin" /></RedirectIfAuthed>} />
              <Route path="signup" element={<RedirectIfAuthed><AuthPage mode="signup" /></RedirectIfAuthed>} />
              <Route path="account" element={<RequireAuth><AccountLayout /></RequireAuth>}>
                <Route index element={<ProfilePage />} />
                <Route path="addresses" element={<AddressBook />} />
              </Route>
              <Route
                path="admin"
                element={
                  <RequireAuth roles={['moderator', 'finance', 'admin', 'super_admin']}>
                    <ComingSoonPage
                      icon={LayoutDashboard}
                      eyebrow="Admin Console"
                      title="Operations dashboard"
                      body="The staff console arrives in a later step: approvals, disputes, payouts and analytics."
                      features={['KYC and listing approvals', 'Dispute resolution', 'Escrow and payout ledger', 'Audit trail']}
                    />
                  </RequireAuth>
                }
              />
              <Route
                path="sell"
                element={
                  <ComingSoonPage
                    icon={Store}
                    eyebrow="Seller Center"
                    title="Start selling on Lekali"
                    body="Seller onboarding is being built next. Soon you will verify your shop and list anything, with a form that adapts to what you sell."
                    features={['Quick KYC with citizenship or PAN/VAT', 'Listing form that adapts per category', 'Sales analytics and inventory alerts', 'Payouts to bank, eSewa or Khalti']}
                  />
                }
              />
              <Route
                path="cart"
                element={
                  <ComingSoonPage
                    icon={ShoppingCart}
                    eyebrow="Cart & Checkout"
                    title="Your cart is on its way"
                    body="Checkout is coming soon, with Nepal-wide delivery and every payment held safely by Lekali Protect until you confirm delivery."
                    features={['One cart across many sellers', 'Province to ward address picker', 'eSewa, Khalti, Fonepay, ConnectIPS, COD', 'Live order tracking']}
                  />
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </PreferencesProvider>
  );
}

export default App;
