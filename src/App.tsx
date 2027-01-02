import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayout";
import { isAuthConfigured } from "./config/env";

import Home from "./pages/Home";

// Only the home page is in the main bundle: it is the landing page, and the others pull in heavy libraries.
const Download = lazy(() => import("./pages/Download"));
const Roadmap = lazy(() => import("./pages/Roadmap"));
const Blog = lazy(() => import("./pages/Blog"));
const Feedback = lazy(() => import("./pages/Feedback"));
const FeedbackFormPage = lazy(() => import("./pages/FeedbackFormPage"));
const BlogPostDetail = lazy(() => import("./pages/BlogPostDetail"));
const FeedbackEditor = lazy(() => import("./pages/FeedbackEditor"));
const FeedbackResults = lazy(() => import("./pages/FeedbackResults"));
const Accessibility = lazy(() => import("./pages/Accessibility"));
const Legal = lazy(() => import("./pages/Legal"));
const AndroidPrivacy = lazy(() => import("./pages/AndroidPrivacy"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const FrontChannelLogout = lazy(() => import("./pages/FrontChannelLogout"));
const NotFound = lazy(() => import("./pages/NotFound"));

const App = () => {
    return (
        <BrowserRouter>
    <Suspense fallback={<div role="status" aria-live="polite">Loading...</div>}>
                <Routes>
                    {isAuthConfigured && (
                        <>
                            <Route path="/auth/callback" element={<AuthCallback />} />
                            <Route path="/auth/front-channel-logout" element={<FrontChannelLogout />} />
                        </>
                    )}

                    <Route element={<MainLayout />}>
                        <Route path="/" element={<Home />} />
                        <Route path="/download" element={<Download />} />
                        <Route path="/roadmap" element={<Roadmap />} />
                        <Route path="/blog" element={<Blog />} />
                        <Route path="/blog/:id" element={<BlogPostDetail />} />
                        <Route path="/feedback" element={<Feedback />} />
                        <Route path="/feedback/:slug" element={<FeedbackFormPage />} />
                        <Route path="/feedback/:formId/edit" element={<FeedbackEditor />} />
                        <Route path="/feedback/:formId/results" element={<FeedbackResults />} />
                        <Route path="/accessibility" element={<Accessibility />} />
                        <Route path="/legal" element={<Legal />} />
                        <Route path="/privacy/android" element={<AndroidPrivacy />} />
                        <Route path="*" element={<NotFound />} />
                    </Route>
                </Routes>
            </Suspense>
        </BrowserRouter>
    );
};

export default App;