"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Star } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/auth.store";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { Badge } from "../ui/badge";

const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string().min(10, "Review must be at least 10 characters"),
});

type ReviewForm = z.infer<typeof reviewSchema>;

interface ProductReviewsProps {
  productId: string;
}

export function ProductReviews({ productId }: ProductReviewsProps) {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);

  const { data: reviews, isLoading } = useQuery({
    queryKey: ["reviews", productId],
    queryFn: async () => {
      const { data } = await api.get(`/products/${productId}/reviews`);
      return data.reviews;
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReviewForm>({
    resolver: zodResolver(reviewSchema),
  });

  const createReviewMutation = useMutation({
    mutationFn: async (data: ReviewForm) => {
      return api.post(`/products/${productId}/reviews`, data);
    },
    onSuccess: () => {
      toast.success("Review submitted successfully");
      reset();
      setRating(0);
      queryClient.invalidateQueries({ queryKey: ["reviews", productId] });
      queryClient.invalidateQueries({ queryKey: ["product", productId] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to submit review");
    },
  });

  const onSubmit = (data: ReviewForm) => {
    createReviewMutation.mutate({ ...data, rating });
  };

  const renderStars = (value: number, interactive = false) => {
    return (
      <div className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-5 w-5 ${
              star <= (interactive ? hoveredRating || rating : value)
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-300"
            } ${interactive ? "cursor-pointer" : ""}`}
            onClick={() => interactive && setRating(star)}
            onMouseEnter={() => interactive && setHoveredRating(star)}
            onMouseLeave={() => interactive && setHoveredRating(0)}
          />
        ))}
      </div>
    );
  };

  if (isLoading) {
    return <div>Loading reviews...</div>;
  }

  return (
    <div className="space-y-8">
      {/* Write Review */}
      {user && (
        <div className="border rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Write a Review</h3>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label>Rating</Label>
              <div className="mt-2">{renderStars(rating, true)}</div>
              {errors.rating && (
                <p className="text-sm text-destructive mt-1">
                  Please select a rating
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="comment">Your Review</Label>
              <Textarea
                id="comment"
                {...register("comment")}
                placeholder="Share your experience with this product..."
                rows={4}
              />
              {errors.comment && (
                <p className="text-sm text-destructive mt-1">
                  {errors.comment.message}
                </p>
              )}
            </div>

            <Button type="submit" disabled={createReviewMutation.isPending}>
              {createReviewMutation.isPending
                ? "Submitting..."
                : "Submit Review"}
            </Button>
          </form>
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">
          Customer Reviews ({reviews?.length || 0})
        </h3>
        {reviews?.length === 0 ? (
          <p className="text-muted-foreground">
            No reviews yet. Be the first to review!
          </p>
        ) : (
          reviews.map((review: any) => (
            <div key={review._id} className="border rounded-lg p-4">
              <div className="flex items-start space-x-4">
                <Avatar>
                  <AvatarImage src={review.user.avatar} />
                  <AvatarFallback>{review.name[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{review.name}</p>
                      <div className="flex items-center space-x-2">
                        {renderStars(review.rating)}
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(review.createdAt), "PPP")}
                        </span>
                      </div>
                    </div>
                    {review.verified && (
                      <Badge variant="secondary">Verified Purchase</Badge>
                    )}
                  </div>
                  <p className="mt-2 text-sm">{review.comment}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
