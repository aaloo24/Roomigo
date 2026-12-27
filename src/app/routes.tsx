import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { ConsentBanner } from '../analytics/consent-banner'
import { usePageChanges } from '../analytics/use-page-changes'
import { Loading } from '../components/loading'
import { LandingPage } from '../features/landing/landing-page'
import { NotFound } from './not-found'
import { usePageTitle } from './page-title'

// Loaded on demand, so the landing page stays light.
const AccountShell = lazy(() => import('./account-shell'))
const SignInPage = lazy(() => import('../features/auth/sign-in-page'))
const RequireSession = lazy(() => import('../features/auth/require-session'))
const DiscoverPage = lazy(() => import('../features/discover/discover-page'))
const RoomsPage = lazy(() => import('../features/rooms/rooms-page'))
const RoomPage = lazy(() => import('../features/rooms/room-page'))
const MyRoomsPage = lazy(() => import('../features/rooms/my-rooms-page'))
const PostPage = lazy(() => import('../features/rooms/post-page'))
const MatchesPage = lazy(() => import('../features/matches/matches-page'))
const ChatPage = lazy(() => import('../features/chat/chat-page'))
const SavedPage = lazy(() => import('../features/saved/saved-page'))
const SettingsPage = lazy(() => import('../features/settings/settings-page'))
const GoodbyePage = lazy(() => import('../features/settings/goodbye-page'))
const ReportsPage = lazy(() => import('../features/safety/reports-page'))
const DashboardPage = lazy(() => import('../features/admin/dashboard-page'))
const WelcomePage = lazy(() => import('../features/profile/welcome-page'))
const ProfilePage = lazy(() => import('../features/profile/profile-page'))
const EditPage = lazy(() => import('../features/profile/edit-page'))
const QuizPage = lazy(() => import('../features/quiz/quiz-page'))
const TermsPage = lazy(() => import('../features/legal/terms-page'))
const PrivacyPage = lazy(() => import('../features/legal/privacy-page'))

export function AppRoutes() {
  usePageTitle()
  usePageChanges()
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route element={<AccountShell />}>
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/goodbye" element={<GoodbyePage />} />
          <Route element={<RequireSession />}>
            <Route path="/discover" element={<DiscoverPage />} />
            <Route path="/rooms" element={<RoomsPage />} />
            <Route path="/rooms/mine" element={<MyRoomsPage />} />
            <Route path="/rooms/new" element={<PostPage />} />
            <Route path="/rooms/:roomId" element={<RoomPage />} />
            <Route path="/rooms/:roomId/edit" element={<PostPage />} />
            <Route path="/matches" element={<MatchesPage />} />
            <Route path="/chat/:personId?" element={<ChatPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/admin/analytics" element={<DashboardPage />} />
            <Route path="/welcome" element={<WelcomePage />} />
            <Route path="/quiz" element={<QuizPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/edit/:section" element={<EditPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      <ConsentBanner />
    </Suspense>
  )
}
