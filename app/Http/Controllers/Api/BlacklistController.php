<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Repositories\BlacklistRepository;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class BlacklistController extends Controller
{
    public function __invoke(Request $request, BlacklistRepository $repository): JsonResponse
    {
        $validator = Validator::make($request->query(), [
            'type' => 'nullable|string|in:all,phone,bank_account,phishing_link',
            'search' => 'nullable|string|max:255',
            'limit' => 'nullable|integer|min:1|max:100',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => [
                'code' => 'VALIDATION_ERROR',
                'message' => $validator->errors()->first(),
            ]], 422);
        }

        $data = $validator->validated();
        $items = $repository->search($data['type'] ?? null, $data['search'] ?? null, $data['limit'] ?? 100);

        return response()->json([
            'blacklist' => $items,
            'total' => $items->count(),
        ]);
    }
}
