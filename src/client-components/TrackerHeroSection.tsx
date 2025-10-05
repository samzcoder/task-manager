"use client";

import React from 'react';
import { motion } from 'framer-motion';

export default function TrackerHeroSection() {
  return (
    <section className="bg-gradient-to-r from-[#9BDCFE] to-[#99AFFC] text-white">
      <div className="max-w-7xl mx-auto px-4 py-20 text-center sm:px-6 lg:px-8 lg:py-24">
        <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
        >
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight">
                Project Tracking System
            </h1>
            <p className="mt-4 text-lg md:text-xl max-w-2xl mx-auto text-white">
                Streamline your workflow, manage tasks, and track project progress in one intuitive place.
            </p>
        </motion.div>
      </div>
    </section>
  );
}
