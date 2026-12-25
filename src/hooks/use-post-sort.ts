import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import type { PostSort } from "../types";
import { useAppDispatch, useAppSelector } from "../store/reducers/store";
import { setPostSort } from "../store/actions/data";

export type PostListType = "publicPosts" | "myPosts";

function isPostSort(value: string | null): value is PostSort {
    return (
        value === "newest" ||
        value === "updated" ||
        value === "oldest"
    );
}

export function usePostSort(listType: PostListType) {
    const dispatch = useAppDispatch();

    const [searchParams, setSearchParams] = useSearchParams();

    const savedSort = useAppSelector(
        (state) => state.data.postSort?.[listType] ?? "newest"
    );

    const urlSort = searchParams.get("sort");

    // Explicit URL preference wins.
    const postSort: PostSort = savedSort;

    // Synchronize an explicit URL preference into Redux.
    useEffect(() => {
        if (!isPostSort(urlSort)) {
            return;
        }

        dispatch(setPostSort({
            list: listType,
            sort: urlSort,
        }));

    }, [urlSort, listType, dispatch]);

    function changeSort(sort: PostSort) {
        dispatch(setPostSort({
            list: listType,
            sort,
        }));

        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev);

                if (sort === "newest") {
                    next.delete("sort");
                } else {
                    next.set("sort", sort);
                }

                return next;
            },
            { replace: true }
        );
    }

    return { postSort, changeSort };
}