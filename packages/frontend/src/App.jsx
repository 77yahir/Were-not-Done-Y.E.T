import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes
} from "react-router-dom";

import Landing from "./pages/Landing";
import PageLayout from "./components/layout/PageLayout";

// Load each page only when the user navigates to it.
const Boardgames = lazy(() => import("./pages/Boardgames"));
const Communities = lazy(() => import("./pages/Communities"));
const CommunityDetails = lazy(
  () => import("./pages/CommunityDetails")
);
const Friends = lazy(() => import("./pages/Friends"));
const Messages = lazy(() => import("./pages/Messages"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const UserProfile = lazy(() => import("./pages/UserProfile"));
const Settings = lazy(() => import("./pages/Settings"));

function PageLoading() {
  return (
    <div
      role="status"
      className="flex min-h-64 flex-col items-center justify-center gap-3 text-parchment-200">
      <div
        aria-hidden="true"
        className="size-8 animate-spin rounded-full border-4 border-parchment-400/30 border-t-parchment-200"
      />
      <p className="font-semibold">Loading page...</p>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />

        <Route element={<PageLayout />}>
          <Route
            path="/collection"
            element={
              <Suspense fallback={<PageLoading />}>
                <Boardgames />
              </Suspense>
            }
          />

          <Route
            path="/wishlist"
            element={
              <Suspense fallback={<PageLoading />}>
                <Wishlist />
              </Suspense>
            }
          />

          <Route
            path="/friends"
            element={
              <Suspense fallback={<PageLoading />}>
                <Friends />
              </Suspense>
            }
          />

          <Route
            path="/settings"
            element={
              <Suspense fallback={<PageLoading />}>
                <Settings />
              </Suspense>
            }
          />

          <Route
            path="/communities"
            element={
              <Suspense fallback={<PageLoading />}>
                <Communities />
              </Suspense>
            }
          />

          <Route
            path="/communities/:groupId"
            element={
              <Suspense fallback={<PageLoading />}>
                <CommunityDetails />
              </Suspense>
            }
          />

          <Route
            path="/messages/:userId?"
            element={
              <Suspense fallback={<PageLoading />}>
                <Messages />
              </Suspense>
            }
          />

          <Route
            path="/messages/communities/:groupId"
            element={
              <Suspense fallback={<PageLoading />}>
                <Messages />
              </Suspense>
            }
          />

          <Route
            path="/users/:userId"
            element={
              <Suspense fallback={<PageLoading />}>
                <UserProfile />
              </Suspense>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
