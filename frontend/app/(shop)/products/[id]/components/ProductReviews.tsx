// app/(shop)/products/[id]/components/ProductReviews.tsx
"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Star, MessageSquare, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import toast from "react-hot-toast";
import { api } from "@/lib/api";

interface Review {
  _id: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
  user?: {
    _id: string;
    name: string;
    avatar?: string;
  };
}

interface ProductReviewsProps {
  productId: string;
}

export function ProductReviews({ productId }: ProductReviewsProps) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [showReviewForm, setShowReviewForm] = useState(false);

  // Fetch reviews using React Query with proper typing
  const { data: reviews = [], isLoading } = useQuery<Review[]>({
    queryKey: ["reviews", productId],
    queryFn: async () => {
      const response = await api.get(`/products/${productId}/reviews`);
      return response.data.reviews || [];
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Submit review mutation
  const submitReviewMutation = useMutation({
    mutationFn: async ({
      rating,
      comment,
    }: {
      rating: number;
      comment: string;
    }) => {
      const response = await api.post(`/products/${productId}/reviews`, {
        rating,
        comment,
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success("Review submitted successfully");
      setRating(5);
      setComment("");
      setShowReviewForm(false);
      // Invalidate and refetch reviews
      queryClient.invalidateQueries({ queryKey: ["reviews", productId] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to submit review");
    },
  });

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please login to write a review");
      return;
    }

    submitReviewMutation.mutate({ rating, comment });
  };

  // Calculate rating distribution with proper typing
  const getRatingDistribution = () => {
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((review: Review) => {
      distribution[review.rating as keyof typeof distribution]++;
    });
    return distribution;
  };

  // Get average rating with proper typing
  const getAverageRating = () => {
    if (reviews.length === 0) return 0;
    const total = reviews.reduce(
      (sum: number, review: Review) => sum + review.rating,
      0
    );
    return total / reviews.length;
  };

  const renderStars = (rating: number, size: "sm" | "md" | "lg" = "md") => {
    const sizeClass =
      size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";

    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              sizeClass,
              star <= rating
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-300 dark:text-gray-600"
            )}
          />
        ))}
      </div>
    );
  };

  const ratingDistribution = getRatingDistribution();
  const averageRating = getAverageRating();

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 space-y-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <MessageSquare className="h-8 w-8 text-primary" />
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100">
            Customer Reviews
          </h2>
          {reviews.length > 0 && (
            <Badge variant="secondary" className="px-3 py-1 text-sm">
              {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
            </Badge>
          )}
        </div>

        {user && (
          <Button
            onClick={() => setShowReviewForm(!showReviewForm)}
            className="bg-primary hover:bg-primary/90"
          >
            {showReviewForm ? "Cancel" : "Write Review"}
          </Button>
        )}
      </div>

      {/* Rating Overview */}
      {reviews.length > 0 && (
        <div className="bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/10 dark:to-orange-900/10 rounded-2xl p-6 border border-yellow-200 dark:border-yellow-800">
          <div className="grid md:grid-cols-3 gap-8">
            {/* Average Rating */}
            <div className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                {averageRating.toFixed(1)}
              </div>
              {renderStars(Math.round(averageRating), "lg")}
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                Based on {reviews.length}{" "}
                {reviews.length === 1 ? "review" : "reviews"}
              </p>
            </div>

            {/* Rating Distribution */}
            <div className="md:col-span-2 space-y-3">
              <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Rating Distribution
              </h4>
              {[5, 4, 3, 2, 1].map((stars) => (
                <div key={stars} className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300 min-w-[60px]">
                    {stars} stars
                  </span>
                  <Progress
                    value={
                      reviews.length > 0
                        ? (ratingDistribution[
                            stars as keyof typeof ratingDistribution
                          ] /
                            reviews.length) *
                          100
                        : 0
                    }
                    className="flex-1 h-2"
                  />
                  <span className="text-sm text-gray-600 dark:text-gray-400 min-w-[30px] text-right">
                    {
                      ratingDistribution[
                        stars as keyof typeof ratingDistribution
                      ]
                    }
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Write Review Form */}
      {showReviewForm && user && (
        <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="font-bold text-lg mb-6 text-gray-900 dark:text-gray-100">
            Write a Review
          </h3>
          <form onSubmit={handleSubmitReview} className="space-y-6">
            <div>
              <Label className="text-base font-medium mb-3 block">Rating</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 hover:scale-110 transition-transform"
                  >
                    <Star
                      className={cn(
                        "h-8 w-8 transition-colors",
                        star <= rating
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-gray-300 dark:text-gray-600 hover:text-yellow-300"
                      )}
                    />
                  </button>
                ))}
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                {rating === 1 && "Poor"}
                {rating === 2 && "Fair"}
                {rating === 3 && "Good"}
                {rating === 4 && "Very Good"}
                {rating === 5 && "Excellent"}
              </p>
            </div>

            <div>
              <Label htmlFor="comment" className="text-base font-medium">
                Your Review
              </Label>
              <Textarea
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with this product..."
                className="mt-2 min-h-[120px] resize-none"
                required
              />
            </div>

            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={submitReviewMutation.isPending}
                className="bg-primary hover:bg-primary/90"
              >
                {submitReviewMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Review"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowReviewForm(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-6">
        {!user && !showReviewForm && reviews.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
            <p className="text-blue-800 dark:text-blue-200 text-center">
              <strong>Want to share your experience?</strong> Please log in to
              write a review.
            </p>
          </div>
        )}

        {reviews.length > 0 ? (
          <div className="space-y-6">
            {reviews.map((review: Review) => (
              <div
                key={review._id}
                className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm"
              >
                <div className="flex items-start gap-4">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={review.user?.avatar} alt={review.name} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {review.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-gray-100">
                          {review.name}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          {renderStars(review.rating, "sm")}
                          <Badge
                            variant={
                              review.rating >= 4
                                ? "default"
                                : review.rating >= 3
                                ? "secondary"
                                : "destructive"
                            }
                            className="text-xs px-2 py-0.5"
                          >
                            {review.rating}/5
                          </Badge>
                        </div>
                      </div>

                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {formatDistanceToNow(new Date(review.createdAt), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>

                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed mt-3">
                      {review.comment}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
              <MessageSquare className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
              No Reviews Yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
              Be the first to share your experience with this product. Your
              feedback helps other customers make informed decisions.
            </p>
            {user && !showReviewForm && (
              <Button
                onClick={() => setShowReviewForm(true)}
                className="bg-primary hover:bg-primary/90"
              >
                Write First Review
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
