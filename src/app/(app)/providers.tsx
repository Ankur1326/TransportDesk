"use client";

import React from "react";
import { Provider } from "react-redux";
import { SessionProvider } from "next-auth/react";

import { store } from "@/redux/store";
import AuthProvider from "@/context/authProvider";

export function Providers({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <SessionProvider>
            <AuthProvider>
                <Provider store={store}>
                    {children}
                </Provider>
            </AuthProvider>
        </SessionProvider>
    );
}