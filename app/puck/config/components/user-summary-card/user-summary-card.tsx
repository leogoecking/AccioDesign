import { Fragment } from "react";
import { cn } from "cn";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";
import type { BadgeVariant } from "~/puck/components/badge";
import {
  CompoundButton,
  type CompoundButtonProps,
} from "~/puck/components/button";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import {
  resolveVisualVariant,
  type UserSummaryCardVisualVariant,
} from "~/puck/components/visual-variants";

export interface TeamMemberItem {
  name: string;
  role: string;
  initials: string;
  avatarUrl?: string;
  status: string;
  statusVariant?: BadgeVariant;
}

export interface UserSummaryCardProps {
  visualVariant?: UserSummaryCardVisualVariant;
  title: string;
  description?: string;
  members: TeamMemberItem[];
  footerButton?: CompoundButtonProps;
}

function getMemberInitials(member: TeamMemberItem): string {
  return member.initials || member.name.slice(0, 2).toUpperCase();
}

export const UserSummaryCard = ({
  visualVariant,
  title,
  description,
  members = [],
  footerButton,
}: UserSummaryCardProps) => {
  const variant = resolveVisualVariant("UserSummaryCard", visualVariant);
  const safeMembers = Array.isArray(members) ? members : [];

  const cardClass = cn("h-full justify-between", {
    "border border-border/80 bg-card shadow-sm ring-0": variant === "refined",
  });

  const headerClass = cn({
    "border-b border-border/70 bg-muted/35 pb-(--card-spacing)":
      variant === "refined",
  });

  const footerClass = cn({
    "border-t border-border/60 bg-muted/20 pt-(--card-spacing)":
      variant === "refined",
  });

  const leadMember = variant === "profile" ? safeMembers[0] : undefined;
  const secondaryMembers =
    variant === "profile" ? safeMembers.slice(1) : safeMembers;

  return (
    <ErrorBoundary>
      <Card data-visual-variant={variant} className={cardClass}>
        <CardHeader className={headerClass}>
          <CardTitle>{title}</CardTitle>
          {description ? (
            <CardDescription>{description}</CardDescription>
          ) : null}
        </CardHeader>

        <CardContent
          className={cn(
            variant === "horizontal"
              ? "grid grid-cols-1 gap-3 @min-[480px]/section:grid-cols-2 @min-[860px]/section:grid-cols-3"
              : "flex flex-col gap-3"
          )}
        >
          {variant === "horizontal" ? (
            safeMembers.map((member, index) => (
              <div
                key={index}
                className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-border/80 bg-muted/25 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <Avatar>
                    {member.avatarUrl ? (
                      <AvatarImage src={member.avatarUrl} alt={member.name} />
                    ) : null}
                    <AvatarFallback>{getMemberInitials(member)}</AvatarFallback>
                  </Avatar>
                  {member.status ? (
                    <Badge
                      variant={member.statusVariant || "secondary"}
                      className="max-w-full truncate"
                    >
                      {member.status}
                    </Badge>
                  ) : null}
                </div>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium text-foreground">
                    {member.name}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {member.role}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <>
              {leadMember ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/35 p-4">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <Avatar className="size-12 ring-2 ring-background shadow-2xs">
                      {leadMember.avatarUrl ? (
                        <AvatarImage
                          src={leadMember.avatarUrl}
                          alt={leadMember.name}
                        />
                      ) : null}
                      <AvatarFallback>
                        {getMemberInitials(leadMember)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-heading text-base font-semibold text-foreground">
                        {leadMember.name}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {leadMember.role}
                      </span>
                    </div>
                  </div>
                  {leadMember.status ? (
                    <Badge variant={leadMember.statusVariant || "secondary"}>
                      {leadMember.status}
                    </Badge>
                  ) : null}
                </div>
              ) : null}

              {secondaryMembers.map((member, index) => (
                <Fragment key={index}>
                  {index > 0 || (variant === "profile" && leadMember) ? (
                    <Separator />
                  ) : null}
                  <div
                    className={cn(
                      "flex items-center justify-between gap-3",
                      variant === "refined" && "py-0.5"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        className={cn(
                          variant === "refined" &&
                            "ring-2 ring-background shadow-2xs"
                        )}
                      >
                        {member.avatarUrl ? (
                          <AvatarImage
                            src={member.avatarUrl}
                            alt={member.name}
                          />
                        ) : null}
                        <AvatarFallback>
                          {getMemberInitials(member)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-medium">
                          {member.name}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                          {member.role}
                        </span>
                      </div>
                    </div>
                    {member.status ? (
                      <Badge variant={member.statusVariant || "secondary"}>
                        {member.status}
                      </Badge>
                    ) : null}
                  </div>
                </Fragment>
              ))}
            </>
          )}
        </CardContent>

        {footerButton?.label ? (
          <CardFooter className={footerClass}>
            <CompoundButton
              label={footerButton.label}
              url={footerButton.url}
              variant={footerButton.variant}
              size={footerButton.size}
              icon={footerButton.icon}
            />
          </CardFooter>
        ) : null}
      </Card>
    </ErrorBoundary>
  );
};
