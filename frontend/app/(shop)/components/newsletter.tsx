"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Mail, Gift, Bell, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Simulate API call
    setTimeout(() => {
      toast.success("🎉 Successfully subscribed! Check your email for your discount code.");
      setEmail("");
      setLoading(false);
    }, 1000);
  };

  return (
    <section className="py-16 sm:py-20 bg-gradient-to-br from-primary via-primary to-primary/90 text-white relative overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          {/* Icon and Badge */}
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="p-4 bg-white/10 backdrop-blur-sm rounded-2xl">
              <Mail className="h-8 w-8" />
            </div>
            <Badge className="bg-gradient-to-r from-amber-400 to-orange-500 text-white font-bold px-4 py-1.5 text-sm animate-pulse">
              <Gift className="h-3.5 w-3.5 mr-1" />
              10% OFF
            </Badge>
          </div>

          {/* Heading */}
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-4">
            Never Miss a Deal!
          </h2>
          <p className="text-base sm:text-lg lg:text-xl mb-2 text-white/90">
            Subscribe to our newsletter and get exclusive offers
          </p>
          <p className="text-sm text-white/70 mb-8">
            Join 50,000+ subscribers and get 10% off your first order
          </p>

          {/* Subscription Form */}
          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto"
          >
            <div className="relative flex-1">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-14 pl-12 bg-white text-gray-900 border-0 rounded-xl text-base shadow-lg focus:ring-2 focus:ring-white/50"
              />
            </div>
            <Button
              type="submit"
              disabled={loading}
              size="lg"
              className="h-14 px-8 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-gray-900 font-bold rounded-xl shadow-lg hover:shadow-xl transition-all border-0"
            >
              {loading ? (
                "Subscribing..."
              ) : (
                <>
                  <Bell className="h-5 w-5 mr-2" />
                  Subscribe Now
                </>
              )}
            </Button>
          </form>

          {/* Trust Text */}
          <p className="text-xs text-white/60 mt-4">
            We respect your privacy. Unsubscribe at any time.
          </p>

          {/* Benefits */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-10">
            {[
              { icon: Gift, text: "Exclusive Deals" },
              { icon: Sparkles, text: "New Arrivals First" },
              { icon: Bell, text: "Flash Sale Alerts" },
            ].map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={index}
                  className="flex items-center justify-center gap-2 text-sm text-white/80"
                >
                  <Icon className="h-4 w-4" />
                  <span>{benefit.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

