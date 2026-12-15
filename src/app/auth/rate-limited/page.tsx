"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RateLimitedPage({
  retryAfter,
}: {
  retryAfter: number;
}) {
  const seconds = retryAfter;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  const minsDisplay = minutes > 0 ? `${minutes} menit` : "";
  const secsDisplay = remainingSeconds > 0 ? `${remainingSeconds} detik` : "";

  const timeDisplay = minsDisplay && secsDisplay
    ? `${minsDisplay} ${secsDisplay}`
    : minsDisplay || secsDisplay;

  return (
    <Card className="mx-auto w-full max-w-md my-8 p-8">
      <CardHeader>
        <CardTitle>Terlalu Banyak Permintaan</CardTitle>
      </CardHeader>
      <CardContent className="text-center">
        <p className="text-2xl font-bold mb-4">Silakan tunggu</p>
        <p className="text-lg text-on-surface-variant mb-8">
          {timeDisplay} kemudian coba lagi
        </p>
        <Button
          onClick={() => window.history.back()}
          className="w-full mt-6"
        >
          Kembali ke Halaman Sebelumnya
        </Button>
      </CardContent>
    </Card>
  );
}